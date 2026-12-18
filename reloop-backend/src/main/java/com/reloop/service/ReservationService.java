package com.reloop.service;

import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.ReservationStatus;
import com.reloop.entity.MaterialListing;
import com.reloop.entity.MaterialRequest;
import com.reloop.entity.Reservation;
import com.reloop.exception.BusinessRuleException;
import com.reloop.exception.InsufficientQuantityException;
import com.reloop.exception.ResourceNotFoundException;
import com.reloop.repository.MaterialListingRepository;
import com.reloop.repository.ReservationRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Safe quantity handling. Every change to a listing's available quantity goes through this class.
 * The listing row is locked with SELECT ... FOR UPDATE and re-read from the database, so two
 * simultaneous accepts can never reserve more than exists.
 */
@Service
@RequiredArgsConstructor
public class ReservationService {

    private final MaterialListingRepository listingRepository;
    private final ReservationRepository reservationRepository;

    @PersistenceContext
    private EntityManager entityManager;

    /** Locks the listing row and refreshes it so the quantity we read is the committed one. */
    private MaterialListing lockListing(Long listingId) {
        MaterialListing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Material not found"));
        entityManager.refresh(listing, LockModeType.PESSIMISTIC_WRITE);
        return listing;
    }

    /** Reserves quantity for an agreed request. Must run inside the caller's transaction. */
    @Transactional(propagation = Propagation.MANDATORY)
    public Reservation reserve(MaterialRequest request, BigDecimal quantity) {
        MaterialListing listing = lockListing(request.getListing().getId());
        if (listing.getStatus() != ListingStatus.ACTIVE) {
            throw new BusinessRuleException("This listing is no longer open for exchanges");
        }
        if (quantity.compareTo(listing.getAvailableQuantity()) > 0) {
            throw new InsufficientQuantityException("Only " + listing.getAvailableQuantity().stripTrailingZeros()
                    .toPlainString() + " " + listing.getUnit() + " is still available");
        }
        listing.setAvailableQuantity(listing.getAvailableQuantity().subtract(quantity));

        Reservation reservation = new Reservation();
        reservation.setRequest(request);
        reservation.setListing(listing);
        reservation.setQuantity(quantity);
        reservation.setStatus(ReservationStatus.ACTIVE);
        return reservationRepository.save(reservation);
    }

    /** Gives a whole active reservation back to the listing (cancellation). */
    @Transactional(propagation = Propagation.MANDATORY)
    public void release(Reservation reservation) {
        if (reservation.getStatus() != ReservationStatus.ACTIVE) {
            return;
        }
        adjustAvailable(reservation.getListing().getId(), reservation.getQuantity());
        reservation.setStatus(ReservationStatus.RELEASED);
        reservation.setReleasedAt(LocalDateTime.now());
    }

    /** Adds (positive) or removes (negative) available quantity, always under the row lock. */
    @Transactional(propagation = Propagation.MANDATORY)
    public void adjustAvailable(Long listingId, BigDecimal delta) {
        if (delta.signum() == 0) {
            return;
        }
        MaterialListing listing = lockListing(listingId);
        BigDecimal updated = listing.getAvailableQuantity().add(delta);
        if (updated.signum() < 0) {
            throw new InsufficientQuantityException("Not enough quantity left on the listing to apply this change");
        }
        if (updated.compareTo(listing.getTotalQuantity()) > 0) {
            updated = listing.getTotalQuantity();
        }
        listing.setAvailableQuantity(updated);
    }
}
