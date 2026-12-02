package com.ajalkar.cafe.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserDto {
    private Long id;
    private Long businessId;
    private Long branchId;
    private String branchName;
    private String businessName;
    private String username;
    private String email;
    private String fullName;
    private String phone;
    private Boolean active;
    private List<String> roles;
    private String userRole;
<<<<<<< Updated upstream
    private String userScope;
    private List<String> permissions;
=======
>>>>>>> Stashed changes
}
