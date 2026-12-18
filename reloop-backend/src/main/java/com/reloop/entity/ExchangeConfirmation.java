package com.reloop.entity;

import com.reloop.entity.Enums.PartyRole;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** One confirmation per party (supplier, buyer) per exchange. */
@Entity
@Table(name = "exchange_confirmations",
        uniqueConstraints = @UniqueConstraint(name = "uk_confirmation_party", columnNames = {"exchange_id", "party_role"}))
@Getter
@Setter
@NoArgsConstructor
public class ExchangeConfirmation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exchange_id", nullable = false)
    private Exchange exchange;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "party_user_id", nullable = false)
    private User partyUser;

    @Enumerated(EnumType.STRING)
    @Column(name = "party_role", nullable = false, length = 20)
    private PartyRole partyRole;

    @Column(name = "confirmed_quantity", nullable = false, precision = 14, scale = 2)
    private BigDecimal confirmedQuantity;

    @Column(name = "confirmed_at", nullable = false)
    private LocalDateTime confirmedAt = LocalDateTime.now();
}
