package com.reloop.service;

import com.reloop.dto.RequestDto.CounterRequest;
import com.reloop.dto.RequestDto.CreateRequest;
import com.reloop.dto.RequestDto.RequestResponse;
import com.reloop.entity.*;
import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.RequestStatus;
import com.reloop.exception.*;
import com.reloop.repository.*;
import com.reloop.validation.StatusTransitions;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RequestService {

    private final MaterialRequestRepository requestRepository;
    private final MaterialListingRepository listingRepository;
    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;
    private final ExchangeRepository exchangeRepository;
    private final ReservationService reservationService;
    private final NotificationService notifications;
    private final ActivityLogService activityLog;
    private final Mapper mapper;

    @PersistenceContext
    private EntityManager entityManager;

    // ------------------------------------------------------------------ buyer

    @Transactional
    public RequestResponse create(Long buyerId, CreateRequest dto) {
        User buyer = user(buyerId);
        MaterialListing listing = listingRepository.findById(dto.materialId())
                .orElseThrow(() -> new ResourceNotFoundException("Material not found"));
        if (listing.getStatus() != ListingStatus.ACTIVE) {
            throw new BusinessRuleException("This material is not open for requests");
        }
        if (listing.getSupplier().getId().equals(buyerId)) {
            throw new BusinessRuleException("You cannot request your own listing");
        }
        String buyerOrganization = profileRepository.findByUserId(buyerId)
                .map(UserProfile::getOrganizationName).map(String::trim).filter(v -> !v.isBlank()).orElse(null);
        String sellerOrganization = profileRepository.findByUserId(listing.getSupplier().getId())
                .map(UserProfile::getOrganizationName).map(String::trim).filter(v -> !v.isBlank()).orElse(null);
        if (buyerOrganization != null && sellerOrganization != null
                && buyerOrganization.equalsIgnoreCase(sellerOrganization)) {
            throw new BusinessRuleException("Your organization cannot request materials that it has listed");
        }
        if (dto.requestedQuantity().compareTo(listing.getAvailableQuantity()) > 0) {
            throw new BadRequestException("Requested quantity exceeds the " + listing.getAvailableQuantity()
                    .stripTrailingZeros().toPlainString() + " " + listing.getUnit() + " available");
        }
        MaterialRequest r = new MaterialRequest();
        r.setListing(listing);
        r.setBuyer(buyer);
        r.setRequestedQuantity(dto.requestedQuantity());
        r.setOfferedQuote(dto.offeredQuote());
        r.setMessage(dto.message());
        r.setCollectionPreferences(dto.collectionPreferences());
        r.setStatus(RequestStatus.PENDING);
        r = requestRepository.save(r);

        notifications.notifyUser(listing.getSupplier(), "NEW_REQUEST",
                buyer.getFullName() + " requested " + qty(r.getRequestedQuantity()) + " " + listing.getUnit()
                        + " of " + listing.getName(), "requests");
        activityLog.log(buyer, "REQUEST_CREATED", "REQUEST", r.getId(), listing.getName());
        return mapper.toRequest(r);
    }

    @Transactional(readOnly = true)
    public List<RequestResponse> mine(Long buyerId) {
        return requestRepository.findByBuyerIdOrderByCreatedAtDesc(buyerId).stream().map(mapper::toRequest).toList();
    }

    @Transactional(readOnly = true)
    public List<RequestResponse> incoming(Long supplierId) {
        return requestRepository.findByListingSupplierIdOrderByCreatedAtDesc(supplierId).stream()
                .map(mapper::toRequest).toList();
    }

    @Transactional(readOnly = true)
    public RequestResponse get(Long userId, Long id) {
        MaterialRequest r = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found"));
        if (!isBuyer(r, userId) && !isSupplier(r, userId)) {
            throw new ForbiddenActionException("You are not a party to this request");
        }
        return mapper.toRequest(r);
    }

    /** Buyer cancels. Supplier or buyer may also cancel an accepted request before collection is scheduled. */
    @Transactional
    public RequestResponse cancel(Long userId, Long id) {
        MaterialRequest r = lock(id);
        boolean buyer = isBuyer(r, userId);
        boolean supplier = isSupplier(r, userId);
        if (!buyer && !supplier) {
            throw new ForbiddenActionException("You are not a party to this request");
        }
        StatusTransitions.checkRequest(r.getStatus(), RequestStatus.CANCELLED);

        if (r.getStatus() == RequestStatus.ACCEPTED) {
            Exchange ex = exchangeRepository.findByRequestId(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
            entityManager.refresh(ex, LockModeType.PESSIMISTIC_WRITE);
            if (ex.getStatus() != ExchangeStatus.AWAITING_COLLECTION) {
                throw new BusinessRuleException("The request can no longer be cancelled because collection has been scheduled");
            }
            StatusTransitions.checkExchange(ex.getStatus(), ExchangeStatus.CANCELLED);
            reservationService.release(ex.getReservation());
            ex.setStatus(ExchangeStatus.CANCELLED);
            User other = buyer ? r.getListing().getSupplier() : r.getBuyer();
            notifications.notifyUser(other, "REQUEST_CANCELLED",
                    "The accepted request for " + r.getListing().getName() + " was cancelled and the quantity was released",
                    "exchanges");
        } else if (!buyer) {
            throw new ForbiddenActionException("Only the buyer can cancel a pending request");
        }
        r.setStatus(RequestStatus.CANCELLED);
        activityLog.log(user(userId), "REQUEST_CANCELLED", "REQUEST", r.getId(), r.getListing().getName());
        return mapper.toRequest(r);
    }

    /** Buyer accepts or rejects the supplier's counter-offer. */
    @Transactional
    public RequestResponse respondToCounter(Long buyerId, Long id, boolean accept) {
        MaterialRequest r = lock(id);
        if (!isBuyer(r, buyerId)) {
            throw new ForbiddenActionException("Only the buyer can respond to a counter-offer");
        }
        if (r.getStatus() != RequestStatus.COUNTERED) {
            throw new BusinessRuleException("There is no counter-offer waiting for your response");
        }
        User supplier = r.getListing().getSupplier();
        if (accept) {
            StatusTransitions.checkRequest(r.getStatus(), RequestStatus.ACCEPTED);
            agree(r, r.getCounterQuantity());
            notifications.notifyUser(supplier, "COUNTER_ACCEPTED", r.getBuyer().getFullName()
                    + " accepted your counter-offer for " + r.getListing().getName(), "exchanges");
        } else {
            StatusTransitions.checkRequest(r.getStatus(), RequestStatus.REJECTED);
            r.setStatus(RequestStatus.REJECTED);
            notifications.notifyUser(supplier, "COUNTER_REJECTED", r.getBuyer().getFullName()
                    + " declined your counter-offer for " + r.getListing().getName(), "requests");
        }
        activityLog.log(r.getBuyer(), accept ? "COUNTER_ACCEPTED" : "COUNTER_REJECTED", "REQUEST", r.getId(), null);
        return mapper.toRequest(r);
    }

    // ------------------------------------------------------------------ supplier

    @Transactional
    public RequestResponse accept(Long supplierId, Long id) {
        MaterialRequest r = lock(id);
        assertSupplier(r, supplierId);
        StatusTransitions.checkRequest(r.getStatus(), RequestStatus.ACCEPTED);
        agree(r, r.getRequestedQuantity());
        notifications.notifyUser(r.getBuyer(), "REQUEST_ACCEPTED", "Your request for " + r.getListing().getName()
                + " was accepted. Quantity " + qty(r.getRequestedQuantity()) + " is reserved for you", "exchanges");
        activityLog.log(user(supplierId), "REQUEST_ACCEPTED", "REQUEST", r.getId(), r.getListing().getName());
        return mapper.toRequest(r);
    }

    @Transactional
    public RequestResponse reject(Long supplierId, Long id) {
        MaterialRequest r = lock(id);
        assertSupplier(r, supplierId);
        StatusTransitions.checkRequest(r.getStatus(), RequestStatus.REJECTED);
        r.setStatus(RequestStatus.REJECTED);
        notifications.notifyUser(r.getBuyer(), "REQUEST_REJECTED",
                "Your request for " + r.getListing().getName() + " was declined", "requests");
        activityLog.log(user(supplierId), "REQUEST_REJECTED", "REQUEST", r.getId(), r.getListing().getName());
        return mapper.toRequest(r);
    }

    @Transactional
    public RequestResponse counter(Long supplierId, Long id, CounterRequest dto) {
        MaterialRequest r = lock(id);
        assertSupplier(r, supplierId);
        StatusTransitions.checkRequest(r.getStatus(), RequestStatus.COUNTERED);
        MaterialListing listing = r.getListing();
        if (dto.counterQuantity().compareTo(listing.getAvailableQuantity()) > 0) {
            throw new BadRequestException("Revised quantity exceeds the " + qty(listing.getAvailableQuantity())
                    + " " + listing.getUnit() + " available");
        }
        r.setCounterQuantity(dto.counterQuantity());
        r.setCounterQuote(dto.counterQuote());
        r.setCounterMessage(dto.counterMessage());
        r.setStatus(RequestStatus.COUNTERED);
        notifications.notifyUser(r.getBuyer(), "COUNTER_OFFER", "The supplier proposed " + qty(dto.counterQuantity())
                + " " + listing.getUnit() + " of " + listing.getName() + ". Please review the counter-offer", "requests");
        activityLog.log(user(supplierId), "REQUEST_COUNTERED", "REQUEST", r.getId(), qty(dto.counterQuantity()));
        return mapper.toRequest(r);
    }

    // ------------------------------------------------------------------ internals

    /** Reserves the agreed quantity, marks the request ACCEPTED and opens the exchange. */
    private void agree(MaterialRequest r, BigDecimal agreedQuantity) {
        Reservation reservation = reservationService.reserve(r, agreedQuantity);
        r.setStatus(RequestStatus.ACCEPTED);

        Exchange ex = new Exchange();
        ex.setRequest(r);
        ex.setReservation(reservation);
        ex.setListing(r.getListing());
        ex.setBuyer(r.getBuyer());
        ex.setSupplier(r.getListing().getSupplier());
        ex.setAgreedQuantity(agreedQuantity);
        ex.setStatus(ExchangeStatus.AWAITING_COLLECTION);
        exchangeRepository.save(ex);
    }

    /** Loads the request and locks its row, so the same request cannot be processed twice at once. */
    private MaterialRequest lock(Long id) {
        MaterialRequest r = requestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found"));
        entityManager.refresh(r, LockModeType.PESSIMISTIC_WRITE);
        return r;
    }

    private void assertSupplier(MaterialRequest r, Long userId) {
        if (!isSupplier(r, userId)) {
            throw new ForbiddenActionException("This request is for another supplier's listing");
        }
    }

    private boolean isBuyer(MaterialRequest r, Long userId) {
        return r.getBuyer().getId().equals(userId);
    }

    private boolean isSupplier(MaterialRequest r, Long userId) {
        return r.getListing().getSupplier().getId().equals(userId);
    }

    private User user(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private String qty(BigDecimal value) {
        return value.stripTrailingZeros().toPlainString();
    }
}
