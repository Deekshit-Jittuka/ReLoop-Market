package com.reloop.service;

import com.reloop.dto.CommonDto.PageResponse;
import com.reloop.dto.ListingDto.ListingResponse;
import com.reloop.dto.VerifierDto.VerificationResponse;
import com.reloop.entity.*;
import com.reloop.entity.Enums.*;
import com.reloop.exception.*;
import com.reloop.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class VerifierService {

    private final MaterialListingRepository listingRepository;
    private final ExchangeRepository exchangeRepository;
    private final DisputeRepository disputeRepository;
    private final VerificationRepository verificationRepository;
    private final UserRepository userRepository;
    private final NotificationService notifications;
    private final ActivityLogService activityLog;
    private final Mapper mapper;

    @Transactional(readOnly = true)
    public Map<String, Object> overview() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("totalFlaggedListings", verificationRepository.countByAction(VerificationAction.FLAGGED));
        m.put("pendingReviews", listingRepository.countByStatus(ListingStatus.FLAGGED));
        m.put("openDisputes", disputeRepository.countByStatusIn(List.of(DisputeStatus.OPEN, DisputeStatus.IN_REVIEW)));
        m.put("awaitingVerification", exchangeRepository.countByStatus(ExchangeStatus.COMPLETED));
        m.put("verifiedExchanges", exchangeRepository.countByStatus(ExchangeStatus.VERIFIED));
        return m;
    }

    /** Lists listings by status (FLAGGED by default, ACTIVE when the verifier wants to flag one). */
    @Transactional(readOnly = true)
    public PageResponse<ListingResponse> listings(ListingStatus status, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 50),
                Sort.by(Sort.Direction.DESC, "updatedAt"));
        return PageResponse.of(listingRepository.findByStatus(status, pageable).map(mapper::toListing));
    }

    /** APPROVE puts a flagged listing back online, REJECT removes it, FLAG pulls an active listing for review. */
    @Transactional
    public ListingResponse reviewListing(Long verifierId, Long listingId, String action, String notes) {
        MaterialListing l = listingRepository.findById(listingId)
                .orElseThrow(() -> new ResourceNotFoundException("Listing not found"));
        User verifier = userRepository.getReferenceById(verifierId);
        VerificationAction recorded;
        String message;
        switch (action) {
            case "APPROVE" -> {
                if (l.getStatus() != ListingStatus.FLAGGED) {
                    throw new BusinessRuleException("Only flagged listings can be approved");
                }
                l.setStatus(ListingStatus.ACTIVE);
                recorded = VerificationAction.APPROVED;
                message = "Your listing " + l.getName() + " passed review and is active again";
            }
            case "REJECT" -> {
                if (l.getStatus() != ListingStatus.FLAGGED && l.getStatus() != ListingStatus.ACTIVE
                        && l.getStatus() != ListingStatus.UNAVAILABLE) {
                    throw new BusinessRuleException("This listing cannot be rejected in its current status");
                }
                l.setStatus(ListingStatus.REMOVED);
                recorded = VerificationAction.REJECTED;
                message = "Your listing " + l.getName() + " was rejected and removed by a verifier";
            }
            case "FLAG" -> {
                if (l.getStatus() != ListingStatus.ACTIVE && l.getStatus() != ListingStatus.UNAVAILABLE) {
                    throw new BusinessRuleException("Only active or unavailable listings can be flagged");
                }
                l.setStatus(ListingStatus.FLAGGED);
                recorded = VerificationAction.FLAGGED;
                message = "Your listing " + l.getName() + " was flagged for review";
            }
            default -> throw new BadRequestException("Unknown action " + action);
        }
        Verification v = new Verification();
        v.setListing(l);
        v.setVerifier(verifier);
        v.setAction(recorded);
        v.setNotes(notes);
        verificationRepository.save(v);
        notifications.notifyUser(l.getSupplier(), "LISTING_REVIEW", message
                + (notes == null || notes.isBlank() ? "" : ". Note: " + notes), "listings");
        activityLog.log(verifier, "LISTING_" + action, "LISTING", l.getId(), notes);
        return mapper.toListing(l);
    }

    @Transactional(readOnly = true)
    public List<VerificationResponse> history() {
        return verificationRepository.findTop100ByOrderByCreatedAtDesc().stream().map(v -> {
            String subject = v.getExchange() != null
                    ? "Exchange #" + v.getExchange().getId() + " " + v.getExchange().getListing().getName()
                    : "Listing #" + v.getListing().getId() + " " + v.getListing().getName();
            return new VerificationResponse(v.getId(), v.getExchange() == null ? null : v.getExchange().getId(),
                    v.getListing() == null ? null : v.getListing().getId(), subject, v.getVerifier().getFullName(),
                    v.getAction(), v.getNotes(), v.getCreatedAt());
        }).toList();
    }
}
