package com.reloop.service;

import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.RequestStatus;
import com.reloop.entity.Enums.Role;
import com.reloop.repository.ExchangeRepository;
import com.reloop.repository.MaterialListingRepository;
import com.reloop.repository.MaterialRequestRepository;
import com.reloop.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Role-specific dashboard card values. Everything is counted from the database. */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private static final List<ExchangeStatus> DONE = List.of(ExchangeStatus.COMPLETED, ExchangeStatus.VERIFIED);
    private static final Set<ListingStatus> LISTED = Set.of(ListingStatus.ACTIVE, ListingStatus.UNAVAILABLE,
            ListingStatus.FLAGGED);

    private final MaterialListingRepository listingRepository;
    private final MaterialRequestRepository requestRepository;
    private final ExchangeRepository exchangeRepository;
    private final NotificationRepository notificationRepository;
    private final NotificationService notificationService;
    private final RequestService requestService;
    private final VerifierService verifierService;

    @Transactional(readOnly = true)
    public Map<String, Object> summary(Long userId, Role role) {
        Map<String, Object> m = new LinkedHashMap<>();
        if (role != Role.VERIFIER) {
            m.put("totalListings", listingRepository.countBySupplierIdAndStatusNot(userId, ListingStatus.REMOVED));
            m.put("activeListings", listingRepository.countBySupplierIdAndStatus(userId, ListingStatus.ACTIVE));
            m.put("totalQuantityListed", listingRepository.sumTotalBySupplier(userId, LISTED));
            m.put("totalRequests", requestRepository.countByBuyerId(userId));
            m.put("myPendingRequests", requestRepository.countByBuyerIdAndStatus(userId, RequestStatus.PENDING));
            m.put("incomingRequests", requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.PENDING));
            m.put("pendingRequests", requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.PENDING));
            m.put("acceptedRequests", requestRepository.countByBuyerIdAndStatus(userId, RequestStatus.ACCEPTED)
                    + requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.ACCEPTED));
            m.put("completedExchanges", exchangeRepository.countBySupplierIdAndStatusIn(userId, DONE)
                    + exchangeRepository.countByBuyerIdAndStatusIn(userId, DONE));
            m.put("recentRequests", requestService.mine(userId).stream().limit(5).toList());
            m.put("recentActivity", notificationRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId).stream()
                    .map(notificationService::toDto).toList());
            return m;
        }
        switch (role) {
            case ORGANIZATION -> {
                m.put("totalListings", listingRepository.countBySupplierIdAndStatusNot(userId, ListingStatus.REMOVED));
                m.put("activeListings", listingRepository.countBySupplierIdAndStatus(userId, ListingStatus.ACTIVE));
                m.put("totalQuantityListed", listingRepository.sumTotalBySupplier(userId, LISTED));
                m.put("totalRequests", requestRepository.countByBuyerId(userId));
                m.put("myPendingRequests", requestRepository.countByBuyerIdAndStatus(userId, RequestStatus.PENDING));
                m.put("incomingRequests", requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.PENDING));
                m.put("pendingRequests", requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.PENDING));
                m.put("acceptedRequests", requestRepository.countByBuyerIdAndStatus(userId, RequestStatus.ACCEPTED)
                        + requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.ACCEPTED));
                m.put("completedExchanges", exchangeRepository.countBySupplierIdAndStatusIn(userId, DONE)
                        + exchangeRepository.countByBuyerIdAndStatusIn(userId, DONE));
                m.put("recentRequests", requestService.mine(userId).stream().limit(5).toList());
                m.put("recentActivity", notificationRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId).stream()
                        .map(notificationService::toDto).toList());
            }
            case SUPPLIER -> {
                m.put("totalListings", listingRepository.countBySupplierIdAndStatusNot(userId, ListingStatus.REMOVED));
                m.put("activeListings", listingRepository.countBySupplierIdAndStatus(userId, ListingStatus.ACTIVE));
                m.put("pendingRequests", requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.PENDING));
                m.put("acceptedRequests", requestRepository.countByListingSupplierIdAndStatus(userId, RequestStatus.ACCEPTED));
                m.put("completedExchanges", exchangeRepository.countBySupplierIdAndStatusIn(userId, DONE));
                m.put("totalQuantityListed", listingRepository.sumTotalBySupplier(userId, LISTED));
                m.put("recentActivity", notificationRepository.findTop6ByUserIdOrderByCreatedAtDesc(userId).stream()
                        .map(notificationService::toDto).toList());
            }
            case BUYER -> {
                m.put("totalRequests", requestRepository.countByBuyerId(userId));
                m.put("pendingRequests", requestRepository.countByBuyerIdAndStatus(userId, RequestStatus.PENDING));
                m.put("acceptedRequests", requestRepository.countByBuyerIdAndStatus(userId, RequestStatus.ACCEPTED));
                m.put("completedExchanges", exchangeRepository.countByBuyerIdAndStatusIn(userId, DONE));
                m.put("recentRequests", requestService.mine(userId).stream().limit(5).toList());
            }
            default -> m.putAll(verifierService.overview());
        }
        return m;
    }
}
