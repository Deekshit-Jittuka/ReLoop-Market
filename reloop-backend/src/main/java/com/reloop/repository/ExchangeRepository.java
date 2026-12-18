package com.reloop.repository;

import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Exchange;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ExchangeRepository extends JpaRepository<Exchange, Long> {

    Optional<Exchange> findByRequestId(Long requestId);

    List<Exchange> findByBuyerIdOrSupplierIdOrderByCreatedAtDesc(Long buyerId, Long supplierId);

    List<Exchange> findAllByOrderByCreatedAtDesc();

    List<Exchange> findByStatusOrderByCreatedAtDesc(ExchangeStatus status);

    List<Exchange> findBySupplierId(Long supplierId);

    List<Exchange> findByBuyerId(Long buyerId);

    long countByStatus(ExchangeStatus status);

    long countByStatusIn(Collection<ExchangeStatus> statuses);

    long countBySupplierIdAndStatusIn(Long supplierId, Collection<ExchangeStatus> statuses);

    long countByBuyerIdAndStatusIn(Long buyerId, Collection<ExchangeStatus> statuses);
}
