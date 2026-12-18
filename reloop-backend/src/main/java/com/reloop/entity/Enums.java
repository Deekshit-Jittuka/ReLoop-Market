package com.reloop.entity;

/** All enumerations used by the domain model, grouped in one file for easy reading. */
public final class Enums {

    private Enums() {
    }

    public enum Role { ORGANIZATION, SUPPLIER, BUYER, VERIFIER }

    public enum ListingStatus { DRAFT, ACTIVE, UNAVAILABLE, FLAGGED, REMOVED }

    public enum UnitType { KG, TONNE, PIECE, METER, SQUARE_METER, LITER, BOX, PALLET }

    public enum ConditionGrade { NEW, LIKE_NEW, GOOD, FAIR, SALVAGE }

    public enum RequestStatus { PENDING, ACCEPTED, REJECTED, COUNTERED, CANCELLED }

    public enum ReservationStatus { ACTIVE, RELEASED, CONSUMED }

    public enum ExchangeStatus {
        AWAITING_COLLECTION, COLLECTION_SCHEDULED, AWAITING_CONFIRMATION, COMPLETED, DISPUTED, VERIFIED, CANCELLED
    }

    public enum PartyRole { SUPPLIER, BUYER }

    public enum VerificationAction { APPROVED, REJECTED, FLAGGED }

    public enum DisputeStatus { OPEN, IN_REVIEW, RESOLVED }
}
