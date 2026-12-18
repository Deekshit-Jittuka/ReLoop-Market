package com.reloop.exception;

import java.time.LocalDateTime;
import java.util.Map;

/** One JSON error shape for the whole API. */
public record ErrorResponse(LocalDateTime timestamp, int status, String error, String message,
                            Map<String, String> fieldErrors) {

    public static ErrorResponse of(int status, String error, String message) {
        return new ErrorResponse(LocalDateTime.now(), status, error, message, Map.of());
    }
}
