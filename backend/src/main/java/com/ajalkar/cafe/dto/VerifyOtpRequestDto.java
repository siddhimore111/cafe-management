package com.ajalkar.cafe.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VerifyOtpRequestDto {
    @NotBlank(message = "Email or username is required")
    private String emailOrUsername;

    @NotBlank(message = "OTP is required")
    private String otp;
}
