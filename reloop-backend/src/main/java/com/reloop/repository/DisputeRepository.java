package com.reloop.repository;

import com.reloop.entity.Dispute;
import com.reloop.entity.Enums.DisputeStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DisputeRepository extends JpaRepository<Dispute, Long> {
    List<Dispute> findAllByOrderByCreatedAtDesc();

    Optional<Dispute> findFirstByExchangeIdOrderByCreatedAtDesc(Long exchangeId);

    long countByStatusIn(Collection<DisputeStatus> statuses);
}
