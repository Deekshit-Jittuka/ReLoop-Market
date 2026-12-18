package com.reloop.exception;

/** Not enough available quantity to reserve. Maps to HTTP 409. */
public class InsufficientQuantityException extends BusinessRuleException {
    public InsufficientQuantityException(String message) {
        super(message);
    }
}
