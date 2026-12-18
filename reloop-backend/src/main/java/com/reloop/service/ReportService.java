package com.reloop.service;

import com.reloop.dto.ReportDto.*;
import com.reloop.entity.*;
import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.Role;
import com.reloop.repository.ExchangeRepository;
import com.reloop.repository.MaterialListingRepository;
import com.reloop.repository.MaterialRequestRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

/**
 * Circularity report built only from database records. Four quantities are kept apart:
 * listed (listing totals), requested (buyer requests), exchanged (confirmed handover quantity of
 * completed exchanges) and verified (the same, once a verifier approved it).
 */
@Service
@RequiredArgsConstructor
public class ReportService {

    private static final Set<ListingStatus> LISTED = Set.of(ListingStatus.ACTIVE, ListingStatus.UNAVAILABLE,
            ListingStatus.FLAGGED);

    private final MaterialListingRepository listingRepository;
    private final MaterialRequestRepository requestRepository;
    private final ExchangeRepository exchangeRepository;

    /** index 0 listed, 1 requested, 2 exchanged, 3 verified */
    private static BigDecimal[] zeros() {
        return new BigDecimal[]{BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO};
    }

    @Transactional(readOnly = true)
    public CircularityReport build(Long userId, Role role) {
        List<MaterialListing> listings;
        List<MaterialRequest> requests;
        List<Exchange> exchanges;
        if (role == Role.VERIFIER) {
            listings = listingRepository.findAll();
            requests = requestRepository.findAll();
            exchanges = exchangeRepository.findAll();
        } else {
            Map<Long, MaterialListing> distinctListings = new LinkedHashMap<>();
            listingRepository.findBySupplierId(userId).forEach(l -> distinctListings.put(l.getId(), l));
            requests = new ArrayList<>();
            requests.addAll(requestRepository.findByBuyerId(userId));
            requests.addAll(requestRepository.findByListingSupplierId(userId));
            exchanges = new ArrayList<>();
            exchanges.addAll(exchangeRepository.findByBuyerId(userId));
            exchanges.addAll(exchangeRepository.findBySupplierId(userId));
            requests.forEach(r -> distinctListings.putIfAbsent(r.getListing().getId(), r.getListing()));
            listings = new ArrayList<>(distinctListings.values());
        }

        BigDecimal[] totals = zeros();
        Map<String, BigDecimal[]> byCategory = new TreeMap<>();
        TreeMap<LocalDate, BigDecimal[]> byDate = new TreeMap<>();
        Map<String, long[]> statusCounts = new LinkedHashMap<>();
        Map<String, BigDecimal> statusQty = new LinkedHashMap<>();

        for (MaterialListing l : listings) {
            statusCounts.computeIfAbsent("LISTING|" + l.getStatus(), k -> new long[1])[0]++;
            statusQty.merge("LISTING|" + l.getStatus(), l.getTotalQuantity(), BigDecimal::add);
            if (LISTED.contains(l.getStatus())) {
                add(totals, 0, l.getTotalQuantity());
                add(byCategory.computeIfAbsent(l.getCategory().getName(), k -> zeros()), 0, l.getTotalQuantity());
                add(byDate.computeIfAbsent(l.getCreatedAt().toLocalDate(), k -> zeros()), 0, l.getTotalQuantity());
            }
        }
        for (MaterialRequest r : requests) {
            statusCounts.computeIfAbsent("REQUEST|" + r.getStatus(), k -> new long[1])[0]++;
            statusQty.merge("REQUEST|" + r.getStatus(), r.getRequestedQuantity(), BigDecimal::add);
            add(totals, 1, r.getRequestedQuantity());
            add(byCategory.computeIfAbsent(r.getListing().getCategory().getName(), k -> zeros()), 1, r.getRequestedQuantity());
            add(byDate.computeIfAbsent(r.getCreatedAt().toLocalDate(), k -> zeros()), 1, r.getRequestedQuantity());
        }
        for (Exchange e : exchanges) {
            statusCounts.computeIfAbsent("EXCHANGE|" + e.getStatus(), k -> new long[1])[0]++;
            statusQty.merge("EXCHANGE|" + e.getStatus(), e.getAgreedQuantity(), BigDecimal::add);
            boolean done = e.getFinalQuantity() != null
                    && (e.getStatus() == ExchangeStatus.COMPLETED || e.getStatus() == ExchangeStatus.VERIFIED);
            if (done) {
                String cat = e.getListing().getCategory().getName();
                add(totals, 2, e.getFinalQuantity());
                add(byCategory.computeIfAbsent(cat, k -> zeros()), 2, e.getFinalQuantity());
                if (e.getCompletedAt() != null) {
                    add(byDate.computeIfAbsent(e.getCompletedAt().toLocalDate(), k -> zeros()), 2, e.getFinalQuantity());
                }
                if (e.getStatus() == ExchangeStatus.VERIFIED) {
                    add(totals, 3, e.getFinalQuantity());
                    add(byCategory.computeIfAbsent(cat, k -> zeros()), 3, e.getFinalQuantity());
                    if (e.getVerifiedAt() != null) {
                        add(byDate.computeIfAbsent(e.getVerifiedAt().toLocalDate(), k -> zeros()), 3, e.getFinalQuantity());
                    }
                }
            }
        }

        List<CategoryQty> categoryRows = byCategory.entrySet().stream()
                .map(en -> new CategoryQty(en.getKey(), en.getValue()[0], en.getValue()[1], en.getValue()[2], en.getValue()[3]))
                .toList();
        List<DayActivity> dayRows = byDate.entrySet().stream()
                .map(en -> new DayActivity(en.getKey(), en.getValue()[0], en.getValue()[1], en.getValue()[2], en.getValue()[3]))
                .toList();
        List<StatusQty> statusRows = new ArrayList<>();
        statusCounts.forEach((key, count) -> {
            String[] parts = key.split("\\|");
            statusRows.add(new StatusQty(parts[0], parts[1], count[0], statusQty.get(key)));
        });
        return new CircularityReport(totals[0], totals[1], totals[2], totals[3], categoryRows, statusRows, dayRows);
    }

    private static void add(BigDecimal[] bucket, int index, BigDecimal value) {
        bucket[index] = bucket[index].add(value);
    }
}
