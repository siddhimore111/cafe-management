package com.ajalkar.cafe.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
public class ServiceUnavailableCustomException extends RuntimeException {
    public ServiceUnavailableCustomException(String message) {
        super(message);
    }
}
