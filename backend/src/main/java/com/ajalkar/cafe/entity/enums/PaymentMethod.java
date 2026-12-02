package com.ajalkar.cafe.entity.enums;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum PaymentMethod {
    CASH, UPI, CARD;

    @JsonCreator
    public static PaymentMethod fromString(String value) {
        if (value == null || value.isBlank()) return CASH;
        String v = value.toUpperCase().trim();
        if (v.contains("UPI") || v.contains("QR") || v.contains("WALLET") || v.contains("ONLINE")) return UPI;
        if (v.contains("CARD") || v.contains("POS")) return CARD;
        return CASH;
    }
}
