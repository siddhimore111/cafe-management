package com.ajalkar.cafe.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ForgotPasswordRequestDto {
    @NotBlank(message = "Registered email address is required")
    @Email(message = "Please provide a valid registered email address")
    private String emailOrUsername;
}
