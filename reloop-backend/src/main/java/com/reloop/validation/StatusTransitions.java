package com.reloop.validation;

import com.reloop.entity.Enums.ExchangeStatus;
import com.reloop.entity.Enums.RequestStatus;
import com.reloop.exception.BusinessRuleException;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

/**
 * The single place that says which status changes are legal. Services call these
 * checks before every change, so arbitrary status updates are impossible.
 */
public final class StatusTransitions {

    private static final Map<RequestStatus, Set<RequestStatus>> REQUEST = new EnumMap<>(RequestStatus.class);
    private static final Map<ExchangeStatus, Set<ExchangeStatus>> EXCHANGE = new EnumMap<>(ExchangeStatus.class);

    static {
        REQUEST.put(RequestStatus.PENDING, EnumSet.of(RequestStatus.ACCEPTED, RequestStatus.REJECTED,
                RequestStatus.COUNTERED, RequestStatus.CANCELLED));
        REQUEST.put(RequestStatus.COUNTERED, EnumSet.of(RequestStatus.ACCEPTED, RequestStatus.REJECTED,
                RequestStatus.CANCELLED));
        REQUEST.put(RequestStatus.ACCEPTED, EnumSet.of(RequestStatus.CANCELLED));
        REQUEST.put(RequestStatus.REJECTED, EnumSet.noneOf(RequestStatus.class));
        REQUEST.put(RequestStatus.CANCELLED, EnumSet.noneOf(RequestStatus.class));

        EXCHANGE.put(ExchangeStatus.AWAITING_COLLECTION, EnumSet.of(ExchangeStatus.COLLECTION_SCHEDULED,
                ExchangeStatus.DISPUTED, ExchangeStatus.CANCELLED));
        EXCHANGE.put(ExchangeStatus.COLLECTION_SCHEDULED, EnumSet.of(ExchangeStatus.COLLECTION_SCHEDULED,
                ExchangeStatus.AWAITING_CONFIRMATION, ExchangeStatus.COMPLETED, ExchangeStatus.DISPUTED));
        EXCHANGE.put(ExchangeStatus.AWAITING_CONFIRMATION, EnumSet.of(ExchangeStatus.COMPLETED,
                ExchangeStatus.DISPUTED));
        EXCHANGE.put(ExchangeStatus.COMPLETED, EnumSet.of(ExchangeStatus.VERIFIED, ExchangeStatus.DISPUTED));
        EXCHANGE.put(ExchangeStatus.DISPUTED, EnumSet.of(ExchangeStatus.COMPLETED));
        EXCHANGE.put(ExchangeStatus.VERIFIED, EnumSet.noneOf(ExchangeStatus.class));
        EXCHANGE.put(ExchangeStatus.CANCELLED, EnumSet.noneOf(ExchangeStatus.class));
    }

    private StatusTransitions() {
    }

    public static void checkRequest(RequestStatus from, RequestStatus to) {
        if (!REQUEST.get(from).contains(to)) {
            throw new BusinessRuleException("Invalid request status change: " + from + " to " + to);
        }
    }

    public static void checkExchange(ExchangeStatus from, ExchangeStatus to) {
        if (!EXCHANGE.get(from).contains(to)) {
            throw new BusinessRuleException("Invalid exchange status change: " + from + " to " + to);
        }
    }
}
