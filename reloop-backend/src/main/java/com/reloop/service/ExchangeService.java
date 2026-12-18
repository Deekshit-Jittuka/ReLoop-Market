package com.reloop.service;

import com.reloop.dto.ExchangeDto.DisputeResponse;
import com.reloop.dto.ExchangeDto.ExchangeResponse;
import com.reloop.entity.*;
import com.reloop.entity.Enums.*;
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
import java.time.LocalDateTime;
import java.util.List;

/** Exchange lifecycle: scheduling, two-party handover confirmation, disputes and verifier decisions. */
@Service
@RequiredArgsConstructor
public class ExchangeService {

    private final ExchangeRepository exchangeRepository;
    private final ExchangeConfirmationRepository confirmationRepository;
    private final DisputeRepository disputeRepository;
    private final VerificationRepository verificationRepository;
    private final UserRepository userRepository;
    private final ReservationService reservationService;
    private final NotificationService notifications;
    private final ActivityLogService activityLog;
    private final Mapper mapper;

    @PersistenceContext
    private EntityManager entityManager;

    // ------------------------------------------------------------------ reads

    @Transactional(readOnly = true)
    public List<ExchangeResponse> mine(Long userId) {
        return exchangeRepository.findByBuyerIdOrSupplierIdOrderByCreatedAtDesc(userId, userId).stream()
                .map(mapper::toExchange).toList();
    }

    @Transactional(readOnly = true)
    public ExchangeResponse get(Long userId, Role role, Long id) {
        Exchange e = find(id);
        if (role != Role.VERIFIER && !e.getBuyer().getId().equals(userId) && !e.getSupplier().getId().equals(userId)) {
            throw new ForbiddenActionException("You are not a party to this exchange");
        }
        return mapper.toExchange(e);
    }

    // ------------------------------------------------------------------ supplier and buyer

    @Transactional
    public ExchangeResponse schedule(Long supplierId, Long id, String location, LocalDateTime when) {
        Exchange e = lock(id);
        if (!e.getSupplier().getId().equals(supplierId)) {
            throw new ForbiddenActionException("Only the supplier can set the collection details");
        }
        StatusTransitions.checkExchange(e.getStatus(), ExchangeStatus.COLLECTION_SCHEDULED);
        e.setCollectionLocation(location.trim());
        e.setCollectionSchedule(when);
        e.setStatus(ExchangeStatus.COLLECTION_SCHEDULED);
        notifications.notifyUser(e.getBuyer(), "COLLECTION_SCHEDULED", "Collection for " + e.getListing().getName()
                + " is scheduled at " + location.trim(), "exchanges");
        activityLog.log(e.getSupplier(), "EXCHANGE_SCHEDULED", "EXCHANGE", e.getId(), location);
        return mapper.toExchange(e);
    }

    /** Each party records the quantity actually handed over. The exchange completes only when both have confirmed. */
    @Transactional
    public ExchangeResponse confirm(Long userId, Long id, BigDecimal actual) {
        Exchange e = lock(id);
        PartyRole role = partyRole(e, userId);
        if (e.getStatus() != ExchangeStatus.COLLECTION_SCHEDULED && e.getStatus() != ExchangeStatus.AWAITING_CONFIRMATION) {
            throw new BusinessRuleException("Handover can be confirmed only after collection is scheduled and before completion");
        }
        if (actual.signum() <= 0 || actual.compareTo(e.getAgreedQuantity()) > 0) {
            throw new BadRequestException("Quantity must be greater than zero and not more than the agreed "
                    + e.getAgreedQuantity().stripTrailingZeros().toPlainString());
        }
        if (confirmationRepository.findByExchangeIdAndPartyRole(id, role).isPresent()) {
            throw new BusinessRuleException("You have already confirmed this handover");
        }
        ExchangeConfirmation c = new ExchangeConfirmation();
        c.setExchange(e);
        c.setPartyUser(userRepository.getReferenceById(userId));
        c.setPartyRole(role);
        c.setConfirmedQuantity(actual);
        confirmationRepository.save(c);

        User actor = userRepository.getReferenceById(userId);
        User other = role == PartyRole.SUPPLIER ? e.getBuyer() : e.getSupplier();
        List<ExchangeConfirmation> all = confirmationRepository.findByExchangeId(id);
        if (all.size() < 2) {
            StatusTransitions.checkExchange(e.getStatus(), ExchangeStatus.AWAITING_CONFIRMATION);
            e.setStatus(ExchangeStatus.AWAITING_CONFIRMATION);
            notifications.notifyUser(other, "CONFIRMATION_NEEDED", "The other party confirmed handover of "
                    + e.getListing().getName() + ". Please confirm your side", "exchanges");
        } else {
            BigDecimal first = all.get(0).getConfirmedQuantity();
            BigDecimal second = all.get(1).getConfirmedQuantity();
            if (first.compareTo(second) == 0) {
                complete(e, first);
                notifications.notifyUser(other, "EXCHANGE_COMPLETED", "Exchange of " + e.getListing().getName()
                        + " is completed and waits for verification", "exchanges");
            } else {
                openDispute(e, actor, "Confirmed quantities differ: supplier "
                        + qty(valueFor(all, PartyRole.SUPPLIER)) + " and buyer " + qty(valueFor(all, PartyRole.BUYER)));
                notifications.notifyUser(other, "DISPUTE_OPENED", "The confirmed quantities for "
                        + e.getListing().getName() + " do not match. A verifier will review", "exchanges");
            }
        }
        activityLog.log(actor, "HANDOVER_CONFIRMED", "EXCHANGE", e.getId(), role + " " + qty(actual));
        return mapper.toExchange(e);
    }

    @Transactional
    public ExchangeResponse reportProblem(Long userId, Long id, String reason) {
        Exchange e = lock(id);
        partyRole(e, userId);
        if (e.getStatus() == ExchangeStatus.VERIFIED || e.getStatus() == ExchangeStatus.DISPUTED
                || e.getStatus() == ExchangeStatus.CANCELLED) {
            throw new BusinessRuleException("A problem cannot be reported for an exchange that is " + e.getStatus());
        }
        User actor = userRepository.getReferenceById(userId);
        openDispute(e, actor, reason.trim());
        User other = e.getBuyer().getId().equals(userId) ? e.getSupplier() : e.getBuyer();
        notifications.notifyUser(other, "DISPUTE_OPENED", "A problem was reported for " + e.getListing().getName(), "exchanges");
        activityLog.log(actor, "PROBLEM_REPORTED", "EXCHANGE", e.getId(), reason);
        return mapper.toExchange(e);
    }

    // ------------------------------------------------------------------ verifier

    @Transactional(readOnly = true)
    public List<ExchangeResponse> listForVerifier(ExchangeStatus status) {
        List<Exchange> list = status == null
                ? exchangeRepository.findAllByOrderByCreatedAtDesc()
                : exchangeRepository.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(mapper::toExchange).toList();
    }

    /** Approve moves COMPLETED to VERIFIED. Reject sends it to DISPUTED with a dispute record. */
    @Transactional
    public ExchangeResponse verify(Long verifierId, Long id, boolean approve, String notes) {
        Exchange e = lock(id);
        if (e.getStatus() != ExchangeStatus.COMPLETED) {
            throw new BusinessRuleException("Only completed exchanges can be verified");
        }
        User verifier = userRepository.getReferenceById(verifierId);
        Verification v = new Verification();
        v.setExchange(e);
        v.setVerifier(verifier);
        v.setNotes(notes);
        if (approve) {
            StatusTransitions.checkExchange(e.getStatus(), ExchangeStatus.VERIFIED);
            e.setStatus(ExchangeStatus.VERIFIED);
            e.setVerifiedBy(verifier);
            e.setVerifiedAt(LocalDateTime.now());
            v.setAction(VerificationAction.APPROVED);
        } else {
            openDispute(e, verifier, "Verification rejected: " + (notes == null || notes.isBlank() ? "no reason given" : notes));
            v.setAction(VerificationAction.REJECTED);
        }
        verificationRepository.save(v);
        String text = approve ? "Exchange of " + e.getListing().getName() + " was verified"
                : "Verification of " + e.getListing().getName() + " was rejected and a dispute was opened";
        notifications.notifyUser(e.getBuyer(), "VERIFICATION_UPDATE", text, "exchanges");
        notifications.notifyUser(e.getSupplier(), "VERIFICATION_UPDATE", text, "exchanges");
        activityLog.log(verifier, approve ? "EXCHANGE_VERIFIED" : "VERIFICATION_REJECTED", "EXCHANGE", e.getId(), notes);
        return mapper.toExchange(e);
    }

    @Transactional(readOnly = true)
    public List<DisputeResponse> disputes() {
        return disputeRepository.findAllByOrderByCreatedAtDesc().stream().map(mapper::toDispute).toList();
    }

    @Transactional
    public DisputeResponse startReview(Long verifierId, Long disputeId) {
        Dispute d = dispute(disputeId);
        if (d.getStatus() != DisputeStatus.OPEN) {
            throw new BusinessRuleException("Only open disputes can be moved to review");
        }
        d.setStatus(DisputeStatus.IN_REVIEW);
        activityLog.log(userRepository.getReferenceById(verifierId), "DISPUTE_REVIEW_STARTED", "DISPUTE", d.getId(), null);
        return mapper.toDispute(d);
    }

    /** The verifier decides the final handed-over quantity; the exchange then becomes COMPLETED. */
    @Transactional
    public DisputeResponse resolve(Long verifierId, Long disputeId, BigDecimal finalQuantity, String notes) {
        Dispute d = dispute(disputeId);
        if (d.getStatus() == DisputeStatus.RESOLVED) {
            throw new BusinessRuleException("This dispute is already resolved");
        }
        Exchange e = lock(d.getExchange().getId());
        if (e.getStatus() != ExchangeStatus.DISPUTED) {
            throw new BusinessRuleException("The exchange is not in dispute");
        }
        if (finalQuantity.compareTo(e.getAgreedQuantity()) > 0) {
            throw new BadRequestException("Final quantity cannot be more than the agreed "
                    + qty(e.getAgreedQuantity()));
        }
        StatusTransitions.checkExchange(e.getStatus(), ExchangeStatus.COMPLETED);
        complete(e, finalQuantity);

        User verifier = userRepository.getReferenceById(verifierId);
        d.setStatus(DisputeStatus.RESOLVED);
        d.setResolutionNotes(notes);
        d.setResolvedBy(verifier);
        d.setResolvedAt(LocalDateTime.now());

        Verification v = new Verification();
        v.setExchange(e);
        v.setVerifier(verifier);
        v.setAction(VerificationAction.APPROVED);
        v.setNotes("Dispute resolved with quantity " + qty(finalQuantity) + ". " + notes);
        verificationRepository.save(v);

        String text = "The dispute for " + e.getListing().getName() + " was resolved by a verifier";
        notifications.notifyUser(e.getBuyer(), "DISPUTE_RESOLVED", text, "exchanges");
        notifications.notifyUser(e.getSupplier(), "DISPUTE_RESOLVED", text, "exchanges");
        activityLog.log(verifier, "DISPUTE_RESOLVED", "DISPUTE", d.getId(), notes);
        return mapper.toDispute(d);
    }

    // ------------------------------------------------------------------ internals

    /**
     * Marks the exchange COMPLETED with the final handed-over quantity and settles the reservation.
     * Any shortfall (agreed minus final) goes back to the listing. Works both for a first
     * completion and for a re-completion after a dispute, because only the change is applied.
     */
    private void complete(Exchange e, BigDecimal finalQty) {
        BigDecimal agreed = e.getAgreedQuantity();
        BigDecimal returnedBefore = e.getFinalQuantity() == null ? BigDecimal.ZERO : agreed.subtract(e.getFinalQuantity());
        BigDecimal returnedNow = agreed.subtract(finalQty);
        reservationService.adjustAvailable(e.getListing().getId(), returnedNow.subtract(returnedBefore));

        e.getReservation().setStatus(ReservationStatus.CONSUMED);
        e.setFinalQuantity(finalQty);
        e.setStatus(ExchangeStatus.COMPLETED);
        e.setCompletedAt(LocalDateTime.now());
    }

    private void openDispute(Exchange e, User raisedBy, String reason) {
        StatusTransitions.checkExchange(e.getStatus(), ExchangeStatus.DISPUTED);
        Dispute d = new Dispute();
        d.setExchange(e);
        d.setRaisedBy(raisedBy);
        d.setReason(reason.length() > 1000 ? reason.substring(0, 1000) : reason);
        d.setStatus(DisputeStatus.OPEN);
        disputeRepository.save(d);
        e.setStatus(ExchangeStatus.DISPUTED);
    }

    private Exchange find(Long id) {
        return exchangeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Exchange not found"));
    }

    private Exchange lock(Long id) {
        Exchange e = find(id);
        entityManager.refresh(e, LockModeType.PESSIMISTIC_WRITE);
        return e;
    }

    private Dispute dispute(Long id) {
        return disputeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Dispute not found"));
    }

    private PartyRole partyRole(Exchange e, Long userId) {
        if (e.getSupplier().getId().equals(userId)) {
            return PartyRole.SUPPLIER;
        }
        if (e.getBuyer().getId().equals(userId)) {
            return PartyRole.BUYER;
        }
        throw new ForbiddenActionException("You are not a party to this exchange");
    }

    private BigDecimal valueFor(List<ExchangeConfirmation> all, PartyRole role) {
        return all.stream().filter(c -> c.getPartyRole() == role).map(ExchangeConfirmation::getConfirmedQuantity)
                .findFirst().orElse(BigDecimal.ZERO);
    }

    private String qty(BigDecimal v) {
        return v.stripTrailingZeros().toPlainString();
    }
}
