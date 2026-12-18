package com.reloop.repository;

import com.reloop.entity.Enums.VerificationAction;
import com.reloop.entity.Verification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VerificationRepository extends JpaRepository<Verification, Long> {
    List<Verification> findTop100ByOrderByCreatedAtDesc();

    long countByAction(VerificationAction action);
}
