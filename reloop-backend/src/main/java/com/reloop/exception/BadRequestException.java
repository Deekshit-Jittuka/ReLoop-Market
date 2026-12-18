package com.reloop.exception;

/** Invalid input that bean validation cannot express. Maps to HTTP 400. */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
