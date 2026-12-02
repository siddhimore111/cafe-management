package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginResponseDto {
    private String token;
    private String refreshToken;
    private String tokenType;
    private Boolean requiresTwoFactor;
    private UserDto user;
    private BusinessDto business;
}
