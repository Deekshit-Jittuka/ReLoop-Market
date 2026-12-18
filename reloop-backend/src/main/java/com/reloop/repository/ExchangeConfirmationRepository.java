package com.reloop.repository;

import com.reloop.entity.Enums.PartyRole;
import com.reloop.entity.ExchangeConfirmation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ExchangeConfirmationRepository extends JpaRepository<ExchangeConfirmation, Long> {
    List<ExchangeConfirmation> findByExchangeId(Long exchangeId);

    Optional<ExchangeConfirmation> findByExchangeIdAndPartyRole(Long exchangeId, PartyRole partyRole);
}
