package com.ajalkar.cafe.dto;

import lombok.*;

import java.time.LocalDateTime;

public class CafeBranchDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        private String branchName;
        private String branchCode;
        private String address;
        private String city;
        private String state;
        private String phone;
        private String managerName;
        
        // Initial Admin login credentials for this branch
        private String adminUsername;
        private String adminPassword;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long businessId;
        private String branchName;
        private String branchCode;
        private String address;
        private String city;
        private String state;
        private String phone;
        private String managerName;
        private String status;
        private String adminUsername;
        private String adminPassword;
        private LocalDateTime createdAt;
    }
}
