package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.ApiResponse;
import com.ajalkar.cafe.dto.CafeBranchDto;
import com.ajalkar.cafe.entity.CafeBranch;
import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.CafeBranchRepository;
import com.ajalkar.cafe.repository.CafeUserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping({"/api/owner/branches", "/api/v1/owner/branches"})
@RequiredArgsConstructor
@Tag(name = "Cafe Multi-Branch Management", description = "Endpoints for Cafe Owner to manage branches")
public class CafeBranchController {

    private final CafeBranchRepository branchRepository;
    private final CafeUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @GetMapping
    @Operation(summary = "List all branches belonging to the business")
    public ResponseEntity<ApiResponse<List<CafeBranchDto.Response>>> listBranches(
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        List<CafeBranch> branches = branchRepository.findByBusinessId(businessId);
        List<CafeBranchDto.Response> responses = branches.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok("Branches fetched successfully", responses));
    }

    @PostMapping
    @Transactional
    @Operation(summary = "Create a new branch and provision its branch admin account atomically")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> createBranch(
            @RequestParam(defaultValue = "1") Long businessId,
            @RequestBody CafeBranchDto.CreateRequest request
    ) {
        // 1. Check max branches limit (e.g., plan limit of 10)
        long currentCount = branchRepository.countByBusinessId(businessId);
        if (currentCount >= 10) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Plan limit reached. Upgrade to add more branches."));
        }

        // 2. Validate username uniqueness if provided
        if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
            if (userRepository.findByUsername(request.getAdminUsername().trim()).isPresent()) {
                return ResponseEntity.badRequest().body(ApiResponse.error("Username already taken for another account"));
            }
        }

        // 3. Create Branch
        CafeBranch branch = CafeBranch.builder()
                .businessId(businessId)
                .branchName(request.getBranchName())
                .branchCode(request.getBranchCode())
                .address(request.getAddress())
                .city(request.getCity())
                .state(request.getState())
                .phone(request.getPhone())
                .managerName(request.getManagerName())
                .status("ACTIVE")
                .build();
        CafeBranch savedBranch = branchRepository.save(branch);

        // 4. Provision Branch Admin account atomically
        if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
            String rawPwd = request.getAdminPassword() != null ? request.getAdminPassword() : "Branch@123";
            CafeUser branchAdmin = CafeUser.builder()
                    .businessId(businessId)
                    .branchId(savedBranch.getId())
                    .username(request.getAdminUsername().trim())
                    .password(passwordEncoder.encode(rawPwd))
                    .fullName(request.getManagerName() != null ? request.getManagerName() : request.getBranchName() + " Admin")
                    .role("BRANCH_ADMIN")
                    .active(true)
                    .build();
            userRepository.save(branchAdmin);
        }

        return ResponseEntity.ok(ApiResponse.ok("Branch created and configured successfully", mapToResponse(savedBranch)));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    @Operation(summary = "Activate or Deactivate a branch")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> toggleBranchStatus(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") Long businessId,
            @RequestParam String status
    ) {
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, businessId)
                .orElse(null);
        if (branch == null) {
            return ResponseEntity.notFound().build();
        }

        branch.setStatus("INACTIVE".equalsIgnoreCase(status) ? "INACTIVE" : "ACTIVE");
        CafeBranch updated = branchRepository.save(branch);
        return ResponseEntity.ok(ApiResponse.ok("Branch status updated to " + branch.getStatus(), mapToResponse(updated)));
    }

    private CafeBranchDto.Response mapToResponse(CafeBranch b) {
        return CafeBranchDto.Response.builder()
                .id(b.getId())
                .businessId(b.getBusinessId())
                .branchName(b.getBranchName())
                .branchCode(b.getBranchCode())
                .address(b.getAddress())
                .city(b.getCity())
                .state(b.getState())
                .phone(b.getPhone())
                .managerName(b.getManagerName())
                .status(b.getStatus())
                .createdAt(b.getCreatedAt())
                .build();
    }
}
