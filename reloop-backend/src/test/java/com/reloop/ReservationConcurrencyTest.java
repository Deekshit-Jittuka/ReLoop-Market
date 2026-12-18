package com.reloop;

import com.reloop.dto.RequestDto.CreateRequest;
import com.reloop.dto.RequestDto.RequestResponse;
import com.reloop.entity.Enums.ConditionGrade;
import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.Enums.Role;
import com.reloop.entity.Enums.UnitType;
import com.reloop.entity.MaterialListing;
import com.reloop.entity.User;
import com.reloop.exception.InsufficientQuantityException;
import com.reloop.repository.MaterialCategoryRepository;
import com.reloop.repository.MaterialListingRepository;
import com.reloop.service.AuthService;
import com.reloop.service.RequestService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Two buyers each request 60 of a 100 unit listing, and the supplier accepts both at the same moment.
 * Exactly one accept may succeed. The other must fail with InsufficientQuantityException.
 */
@SpringBootTest
@ActiveProfiles("test")
class ReservationConcurrencyTest {

    @Autowired
    AuthService authService;
    @Autowired
    RequestService requestService;
    @Autowired
    MaterialListingRepository listingRepository;
    @Autowired
    MaterialCategoryRepository categoryRepository;

    @Test
    void simultaneousAcceptsNeverReserveMoreThanExists() throws Exception {
        String tag = UUID.randomUUID().toString().substring(0, 8);
        User supplier = authService.createUser("Supplier " + tag, "s-" + tag + "@test.local", "Password@123",
                "+91 90000 00001", Role.SUPPLIER, "Org", "Company");
        User buyerA = authService.createUser("Buyer A " + tag, "a-" + tag + "@test.local", "Password@123",
                "+91 90000 00002", Role.BUYER, "Org", "Company");
        User buyerB = authService.createUser("Buyer B " + tag, "b-" + tag + "@test.local", "Password@123",
                "+91 90000 00003", Role.BUYER, "Org", "Company");

        MaterialListing listing = new MaterialListing();
        listing.setSupplier(supplier);
        listing.setCategory(categoryRepository.findAllByOrderByNameAsc().get(0));
        listing.setName("Concurrency test material");
        listing.setTotalQuantity(new BigDecimal("100"));
        listing.setAvailableQuantity(new BigDecimal("100"));
        listing.setUnit(UnitType.KG);
        listing.setConditionGrade(ConditionGrade.GOOD);
        listing.setLocation("Test city");
        listing.setStatus(ListingStatus.ACTIVE);
        listing = listingRepository.save(listing);

        RequestResponse r1 = requestService.create(buyerA.getId(),
                new CreateRequest(listing.getId(), new BigDecimal("60"), null, null, null));
        RequestResponse r2 = requestService.create(buyerB.getId(),
                new CreateRequest(listing.getId(), new BigDecimal("60"), null, null, null));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger success = new AtomicInteger();
        AtomicInteger insufficient = new AtomicInteger();
        Long supplierId = supplier.getId();
        Callable<Void> a = accept(supplierId, r1.id(), start, success, insufficient);
        Callable<Void> b = accept(supplierId, r2.id(), start, success, insufficient);
        Future<Void> f1 = pool.submit(a);
        Future<Void> f2 = pool.submit(b);
        start.countDown();
        f1.get(30, TimeUnit.SECONDS);
        f2.get(30, TimeUnit.SECONDS);
        pool.shutdown();

        assertEquals(1, success.get(), "exactly one accept should succeed");
        assertEquals(1, insufficient.get(), "the other accept should be refused for insufficient quantity");
        MaterialListing reloaded = listingRepository.findById(listing.getId()).orElseThrow();
        assertEquals(0, new BigDecimal("40").compareTo(reloaded.getAvailableQuantity()),
                "available quantity must be 100 - 60 = 40");
    }

    private Callable<Void> accept(Long supplierId, Long requestId, CountDownLatch start, AtomicInteger success,
                                  AtomicInteger insufficient) {
        return () -> {
            start.await();
            try {
                requestService.accept(supplierId, requestId);
                success.incrementAndGet();
            } catch (InsufficientQuantityException ex) {
                insufficient.incrementAndGet();
            }
            return null;
        };
    }
}
