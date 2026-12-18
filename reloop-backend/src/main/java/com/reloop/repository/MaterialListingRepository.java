package com.reloop.repository;

import com.reloop.entity.Enums.ListingStatus;
import com.reloop.entity.MaterialListing;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;

public interface MaterialListingRepository extends JpaRepository<MaterialListing, Long>,
        JpaSpecificationExecutor<MaterialListing> {

    Page<MaterialListing> findBySupplierIdAndStatusNot(Long supplierId, ListingStatus status, Pageable pageable);

    Page<MaterialListing> findByStatus(ListingStatus status, Pageable pageable);

    List<MaterialListing> findBySupplierId(Long supplierId);

    List<MaterialListing> findTop8ByStatusAndAvailableQuantityGreaterThanOrderByCreatedAtDesc(
            ListingStatus status, BigDecimal minAvailable);

    long countByStatus(ListingStatus status);

    long countBySupplierIdAndStatus(Long supplierId, ListingStatus status);

    long countBySupplierIdAndStatusNot(Long supplierId, ListingStatus status);

    @Query("select coalesce(sum(l.totalQuantity), 0) from MaterialListing l "
            + "where l.supplier.id = :supplierId and l.status in :statuses")
    BigDecimal sumTotalBySupplier(@Param("supplierId") Long supplierId,
                                  @Param("statuses") Collection<ListingStatus> statuses);

    @Query("select coalesce(sum(l.totalQuantity), 0) from MaterialListing l where l.status in :statuses")
    BigDecimal sumTotal(@Param("statuses") Collection<ListingStatus> statuses);
}
