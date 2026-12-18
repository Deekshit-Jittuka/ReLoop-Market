package com.reloop.repository;

import com.reloop.entity.Enums.RequestStatus;
import com.reloop.entity.MaterialRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MaterialRequestRepository extends JpaRepository<MaterialRequest, Long> {

    List<MaterialRequest> findByBuyerIdOrderByCreatedAtDesc(Long buyerId);

    List<MaterialRequest> findByListingSupplierIdOrderByCreatedAtDesc(Long supplierId);

    List<MaterialRequest> findByBuyerId(Long buyerId);

    List<MaterialRequest> findByListingSupplierId(Long supplierId);

    boolean existsByListingId(Long listingId);

    long countByBuyerId(Long buyerId);

    long countByBuyerIdAndStatus(Long buyerId, RequestStatus status);

    long countByListingSupplierIdAndStatus(Long supplierId, RequestStatus status);
}
