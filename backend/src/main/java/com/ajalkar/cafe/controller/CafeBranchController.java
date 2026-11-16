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
@RequestMapping({"/api/owner/branches", "/api/v1/owner/branches", "/api/cafe/branches"})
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
        // Check if branch with same name already exists for this business
        CafeBranch existingBranch = branchRepository.findByBusinessId(businessId).stream()
                .filter(b -> b.getBranchName() != null && b.getBranchName().trim().equalsIgnoreCase(request.getBranchName().trim()))
                .findFirst()
                .orElse(null);

        if (existingBranch != null) {
            if (request.getBranchCode() != null && !request.getBranchCode().trim().isEmpty()) {
                existingBranch.setBranchCode(request.getBranchCode().trim());
            }
            if (request.getAddress() != null) existingBranch.setAddress(request.getAddress().trim());
            if (request.getCity() != null) existingBranch.setCity(request.getCity().trim());
            if (request.getState() != null) existingBranch.setState(request.getState().trim());
            if (request.getPhone() != null) existingBranch.setPhone(request.getPhone().trim());
            if (request.getManagerName() != null) existingBranch.setManagerName(request.getManagerName().trim());
            if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
                existingBranch.setAdminUsername(request.getAdminUsername().trim());
            }
            if (request.getAdminPassword() != null && !request.getAdminPassword().trim().isEmpty()) {
                existingBranch.setAdminPassword(request.getAdminPassword().trim());
            }
            CafeBranch saved = branchRepository.save(existingBranch);
            return ResponseEntity.ok(ApiResponse.ok("Branch updated successfully", mapToResponse(saved)));
        }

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
        String code = request.getBranchCode() != null && !request.getBranchCode().trim().isEmpty()
                ? request.getBranchCode().trim().toUpperCase()
                : "BR-" + String.format("%02d", currentCount + 1);

        CafeBranch branch = CafeBranch.builder()
                .businessId(businessId)
                .branchName(request.getBranchName().trim())
                .branchCode(code)
                .address(request.getAddress() != null ? request.getAddress().trim() : "")
                .city(request.getCity() != null ? request.getCity().trim() : "Pune")
                .state(request.getState() != null ? request.getState().trim() : "Maharashtra")
                .phone(request.getPhone() != null ? request.getPhone().trim() : "")
                .managerName(request.getManagerName() != null ? request.getManagerName().trim() : "Branch Manager")
                .adminUsername(request.getAdminUsername() != null ? request.getAdminUsername().trim() : null)
                .adminPassword(request.getAdminPassword() != null ? request.getAdminPassword().trim() : null)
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
        boolean isActive = "ACTIVE".equalsIgnoreCase(branch.getStatus());
        List<CafeUser> branchUsers = userRepository.findByBusinessId(businessId).stream()
                .filter(u -> branch.getId().equals(u.getBranchId()))
                .toList();
        for (CafeUser u : branchUsers) {
            u.setActive(isActive);
            userRepository.save(u);
        }
        return ResponseEntity.ok(ApiResponse.ok("Branch status updated to " + branch.getStatus(), mapToResponse(updated)));
    }

    @GetMapping("/status/{id}")
    @Operation(summary = "Check live status of an outlet")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> getBranchStatus(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, businessId).orElse(null);
        if (branch == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(ApiResponse.ok("Branch status fetched", mapToResponse(branch)));
    }

    @PutMapping("/{id}")
    @Transactional
    @Operation(summary = "Update branch outlet metadata")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> updateBranch(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") Long businessId,
            @RequestBody CafeBranchDto.CreateRequest request
    ) {
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, businessId)
                .orElse(null);
        if (branch == null) {
            return ResponseEntity.notFound().build();
        }

        if (request.getBranchName() != null) branch.setBranchName(request.getBranchName().trim());
        if (request.getBranchCode() != null) branch.setBranchCode(request.getBranchCode().trim());
        if (request.getAddress() != null) branch.setAddress(request.getAddress().trim());
        if (request.getCity() != null) branch.setCity(request.getCity().trim());
        if (request.getState() != null) branch.setState(request.getState().trim());
        if (request.getPhone() != null) branch.setPhone(request.getPhone().trim());
        if (request.getManagerName() != null) branch.setManagerName(request.getManagerName().trim());
        if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
            branch.setAdminUsername(request.getAdminUsername().trim());
        }
        if (request.getAdminPassword() != null && !request.getAdminPassword().trim().isEmpty()) {
            branch.setAdminPassword(request.getAdminPassword().trim());
        }

        CafeBranch savedBranch = branchRepository.save(branch);

        // Update branch admin if password or username provided
        if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
            List<CafeUser> users = userRepository.findByBusinessId(businessId);
            CafeUser branchAdmin = users.stream()
                    .filter(u -> savedBranch.getId().equals(u.getBranchId()) && "BRANCH_ADMIN".equalsIgnoreCase(u.getRole()))
                    .findFirst()
                    .orElse(null);

            if (branchAdmin != null) {
                branchAdmin.setUsername(request.getAdminUsername().trim());
                if (request.getAdminPassword() != null && !request.getAdminPassword().trim().isEmpty()) {
                    branchAdmin.setPassword(passwordEncoder.encode(request.getAdminPassword().trim()));
                }
                if (request.getManagerName() != null) {
                    branchAdmin.setFullName(request.getManagerName().trim());
                }
                userRepository.save(branchAdmin);
            } else {
                String rawPwd = request.getAdminPassword() != null ? request.getAdminPassword().trim() : "Branch@123";
                CafeUser newAdmin = CafeUser.builder()
                        .businessId(businessId)
                        .branchId(savedBranch.getId())
                        .username(request.getAdminUsername().trim())
                        .password(passwordEncoder.encode(rawPwd))
                        .fullName(request.getManagerName() != null ? request.getManagerName() : request.getBranchName() + " Admin")
                        .role("BRANCH_ADMIN")
                        .active(true)
                        .build();
                userRepository.save(newAdmin);
            }
        }

        return ResponseEntity.ok(ApiResponse.ok("Branch updated successfully", mapToResponse(savedBranch)));
    }

    @DeleteMapping("/{id}")
    @Transactional
    @Operation(summary = "Delete a branch")
    public ResponseEntity<ApiResponse<Void>> deleteBranch(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") Long businessId
    ) {
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, businessId)
                .orElse(null);
        if (branch == null) {
            return ResponseEntity.notFound().build();
        }

        if (branch.getId() != null && branch.getId() == 1L) {
            return ResponseEntity.badRequest().body(ApiResponse.error("The primary headquarters branch (HQ-01) cannot be deleted. You can edit its details or deactivate it."));
        }

        long branchCount = branchRepository.countByBusinessId(businessId);
        if (branchCount <= 1) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Cannot delete the only remaining branch. At least one branch must remain configured."));
        }

        // Clean up or reassign associated users
        List<CafeUser> users = userRepository.findByBusinessId(businessId);
        for (CafeUser u : users) {
            if (id.equals(u.getBranchId())) {
                if ("BRANCH_ADMIN".equalsIgnoreCase(u.getRole())) {
                    userRepository.delete(u);
                } else {
                    u.setBranchId(1L);
                    userRepository.save(u);
                }
            }
        }

        branchRepository.delete(branch);
        return ResponseEntity.ok(ApiResponse.ok("Branch deleted successfully", null));
    }

    private CafeBranchDto.Response mapToResponse(CafeBranch b) {
        String username = b.getAdminUsername();
        String password = b.getAdminPassword();
        if (username == null || username.trim().isEmpty()) {
            List<CafeUser> users = userRepository.findByBusinessId(b.getBusinessId());
            for (CafeUser u : users) {
                if (b.getId().equals(u.getBranchId()) && "BRANCH_ADMIN".equalsIgnoreCase(u.getRole())) {
                    username = u.getUsername();
                    break;
                }
            }
        }
        if (username == null || username.trim().isEmpty()) {
            if (b.getId() != null && b.getId() == 1L) {
                username = "hq01_admin";
            }
        }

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
                .adminUsername(username)
                .adminPassword(password)
                .createdAt(b.getCreatedAt())
                .build();
    }
}
