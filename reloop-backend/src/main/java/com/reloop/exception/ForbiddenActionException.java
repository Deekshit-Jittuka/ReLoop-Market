package com.reloop.exception;

/** The signed-in user is not allowed to do this (wrong owner or role). Maps to HTTP 403. */
public class ForbiddenActionException extends RuntimeException {
    public ForbiddenActionException(String message) {
        super(message);
    }
}
