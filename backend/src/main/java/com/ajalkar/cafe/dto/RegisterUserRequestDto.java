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
public class RegisterUserRequestDto {
    @NotBlank(message = "Full name is required")
    private String fullName;
    private String businessName;
    private String username;
    @NotBlank(message = "Email is required")
    private String email;
    @NotBlank(message = "Password is required")
    private String password;
    private String phone;
    private String industryType;
    private String businessType;
    private String userRole;
    private String role;
    private String address;
    private String city;
    private String state;
}
