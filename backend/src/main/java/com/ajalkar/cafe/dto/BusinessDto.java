package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BusinessDto {
    private Long id;
    private String name;
    private String code;
    private String industryType;
    private String businessType;
    private String planId;
    private String ownerName;
    private String status;
    private String contactEmail;
    private String phone;
    private String address;
    private String city;
    private String state;
    private String currency;
    private String taxNumber;
    private Boolean active;
}
