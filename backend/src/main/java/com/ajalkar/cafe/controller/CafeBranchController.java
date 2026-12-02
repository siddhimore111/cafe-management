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
@RequestMapping({"/api/owner/branches", "/api/v1/owner/branches", "/api/cafe/branches", "/api/branches"})
@RequiredArgsConstructor
@Tag(name = "Cafe Multi-Branch Management", description = "Endpoints for Cafe Owner to manage branches")
public class CafeBranchController {

    private final CafeBranchRepository branchRepository;
    private final CafeUserRepository userRepository;
    private final com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository;
    private final PasswordEncoder passwordEncoder;
    private final com.ajalkar.cafe.service.CafeRealTimeSyncService realTimeSyncService;
    private final com.ajalkar.cafe.repository.CafeTableRepository tableRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.ajalkar.cafe.platform.service.PlatformProvisioningService platformProvisioningService;

    @GetMapping
    @Operation(summary = "List branches accessible to the current user within their business")
    public ResponseEntity<ApiResponse<List<CafeBranchDto.Response>>> listBranches(
            @RequestParam(required = false) Long businessId
    ) {
        Long effBusinessId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        Long restrictedBranchId = com.ajalkar.cafe.security.SecurityUtils.resolveEffectiveBranchId(null);
        List<CafeBranch> branches = branchRepository.findByBusinessId(effBusinessId);
        if (restrictedBranchId != null) {
            branches = branches.stream()
                    .filter(b -> restrictedBranchId.equals(b.getId()))
                    .collect(Collectors.toList());
        }
        List<CafeBranchDto.Response> responses = branches.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
        return ResponseEntity.ok(ApiResponse.ok("Branches fetched successfully", responses));
    }

    @PostMapping
    @Transactional
    @Operation(summary = "Create a new branch and provision its branch admin account atomically")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> createBranch(
            @RequestParam(required = false) Long businessId,
            @RequestBody CafeBranchDto.CreateRequest request
    ) {
        com.ajalkar.cafe.security.SecurityUtils.requireAdminOrOwner("Only Business Admin / Owner can create or modify branches.");
        Long effBusinessId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        // Check if branch with same name already exists for this business
        CafeBranch existingBranch = branchRepository.findByBusinessId(effBusinessId).stream()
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
            existingBranch.setAdminPassword(null);
            CafeBranch saved = branchRepository.save(existingBranch);
            CafeBranchDto.Response resp = mapToResponse(saved);
            if (realTimeSyncService != null) {
                try {
                    realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                            .eventType("BRANCH_UPDATED")
                            .businessId(saved.getBusinessId() != null ? saved.getBusinessId() : effBusinessId)
                            .branchId(saved.getId())
                            .branchName(saved.getBranchName())
                            .entityId(String.valueOf(saved.getId()))
                            .action("UPDATE")
                            .timestamp(System.currentTimeMillis())
                            .message("Branch '" + saved.getBranchName() + "' updated")
                            .payload(resp)
                            .build());
                } catch (Exception ignored) {}
            }
            return ResponseEntity.ok(ApiResponse.ok("Branch updated successfully", resp));
        }

        // 1. Verify business supports multi-branch and enforce branch limit
        com.ajalkar.cafe.entity.CafeBusiness biz = businessRepository.findById(effBusinessId).orElse(null);
        long currentCount = branchRepository.countByBusinessId(effBusinessId);
        if (biz != null && "SINGLE".equalsIgnoreCase(biz.getBusinessType()) && currentCount >= 1) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Single-cafe accounts support one primary branch."));
        }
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
                .businessId(effBusinessId)
                .branchName(request.getBranchName().trim())
                .branchCode(code)
                .address(request.getAddress() != null ? request.getAddress().trim() : "")
                .city(request.getCity() != null ? request.getCity().trim() : "Pune")
                .state(request.getState() != null ? request.getState().trim() : "Maharashtra")
                .phone(request.getPhone() != null ? request.getPhone().trim() : "")
                .managerName(request.getManagerName() != null ? request.getManagerName().trim() : "Branch Manager")
                .adminUsername(request.getAdminUsername() != null ? request.getAdminUsername().trim() : null)
                .adminPassword(null)
                .status("ACTIVE")
                .build();
        CafeBranch savedBranch = branchRepository.save(branch);

        // 4. Provision Branch Admin account atomically
        CafeUser createdBranchAdmin = null;
        if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
            String rawPwd = request.getAdminPassword() != null ? request.getAdminPassword() : "Branch@123";
            CafeUser branchAdmin = CafeUser.builder()
                    .businessId(effBusinessId)
                    .branchId(savedBranch.getId())
                    .username(request.getAdminUsername().trim())
                    .password(passwordEncoder.encode(rawPwd))
                    .fullName(request.getManagerName() != null ? request.getManagerName() : request.getBranchName() + " Admin")
                    .role("BRANCH_ADMIN")
                    .active(true)
                    .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                    .build();
            createdBranchAdmin = userRepository.save(branchAdmin);
        }

        if (platformProvisioningService != null && biz != null) {
            com.ajalkar.cafe.security.CafeUserPrincipal actor = com.ajalkar.cafe.security.SecurityUtils.getCurrentUser();
            platformProvisioningService.provisionOnOwnerBranchCreate(
                    biz, savedBranch, createdBranchAdmin, actor != null ? actor.getId() : null);
        }

        CafeBranchDto.Response resp = mapToResponse(savedBranch);
        if (realTimeSyncService != null) {
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("BRANCH_UPDATED")
                    .businessId(effBusinessId)
                    .branchId(savedBranch.getId())
                    .branchName(savedBranch.getBranchName())
                    .entityId(String.valueOf(savedBranch.getId()))
                    .action("CREATE")
                    .timestamp(System.currentTimeMillis())
                    .message("Branch '" + savedBranch.getBranchName() + "' created and connected")
                    .payload(resp)
                    .build());
        }

        return ResponseEntity.ok(ApiResponse.ok("Branch created and configured successfully", resp));
    }

    @PatchMapping("/{id}/status")
    @Transactional
    @Operation(summary = "Activate or Deactivate a branch")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> toggleBranchStatus(
            @PathVariable Long id,
            @RequestParam(required = false) Long businessId,
            @RequestParam String status
    ) {
        com.ajalkar.cafe.security.SecurityUtils.requireAdminOrOwner("Only Business Admin / Owner can change branch status.");
        Long effBusinessId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, effBusinessId)
                .orElse(null);
        if (branch == null) {
            return ResponseEntity.notFound().build();
        }

        branch.setStatus("INACTIVE".equalsIgnoreCase(status) ? "INACTIVE" : "ACTIVE");
        CafeBranch updated = branchRepository.save(branch);
        boolean isActive = "ACTIVE".equalsIgnoreCase(branch.getStatus());
        List<CafeUser> branchUsers = userRepository.findByBusinessId(effBusinessId).stream()
                .filter(u -> branch.getId().equals(u.getBranchId()))
                .filter(u -> {
                    String r = u.getRole() != null ? u.getRole().toUpperCase().trim() : "";
                    return !("ADMIN".equals(r) || "OWNER".equals(r) || "ADMIN_OWNER".equals(r) || "SUPER_ADMIN".equals(r));
                })
                .toList();
        for (CafeUser u : branchUsers) {
            u.setActive(isActive);
            userRepository.save(u);
        }

        CafeBranchDto.Response resp = mapToResponse(updated);
        if (realTimeSyncService != null) {
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("BRANCH_STATUS_CHANGED")
                    .businessId(effBusinessId)
                    .branchId(updated.getId())
                    .branchName(updated.getBranchName())
                    .entityId(String.valueOf(updated.getId()))
                    .action("STATUS_CHANGE")
                    .timestamp(System.currentTimeMillis())
                    .message("Branch '" + updated.getBranchName() + "' is now " + updated.getStatus())
                    .payload(resp)
                    .build());
        }

        return ResponseEntity.ok(ApiResponse.ok("Branch status updated to " + branch.getStatus(), resp));
    }

    @GetMapping("/status/{id}")
    @Operation(summary = "Check live status of an outlet")
    public ResponseEntity<ApiResponse<CafeBranchDto.Response>> getBranchStatus(
            @PathVariable Long id,
            @RequestParam(required = false) Long businessId
    ) {
        Long effBusinessId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        com.ajalkar.cafe.security.SecurityUtils.validateBusinessAndBranchAccess(effBusinessId, id);
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, effBusinessId).orElse(null);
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
            @RequestParam(required = false) Long businessId,
            @RequestBody CafeBranchDto.CreateRequest request
    ) {
        com.ajalkar.cafe.security.SecurityUtils.requireAdminOrOwner("Only Business Admin / Owner can update branch details.");
        Long effBusinessId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, effBusinessId)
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
        branch.setAdminPassword(null);

        CafeBranch savedBranch = branchRepository.save(branch);

        // Update branch admin if password or username provided
        if (request.getAdminUsername() != null && !request.getAdminUsername().trim().isEmpty()) {
            List<CafeUser> users = userRepository.findByBusinessId(effBusinessId);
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
                        .businessId(effBusinessId)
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

        CafeBranchDto.Response resp = mapToResponse(savedBranch);
        if (realTimeSyncService != null) {
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("BRANCH_UPDATED")
                    .businessId(effBusinessId)
                    .branchId(savedBranch.getId())
                    .branchName(savedBranch.getBranchName())
                    .entityId(String.valueOf(savedBranch.getId()))
                    .action("UPDATE")
                    .timestamp(System.currentTimeMillis())
                    .message("Branch '" + savedBranch.getBranchName() + "' details updated")
                    .payload(resp)
                    .build());
        }

        return ResponseEntity.ok(ApiResponse.ok("Branch updated successfully", resp));
    }

    @DeleteMapping("/{id}")
    @Transactional
    @Operation(summary = "Delete a branch")
    public ResponseEntity<ApiResponse<Void>> deleteBranch(
            @PathVariable Long id,
            @RequestParam(required = false) Long businessId
    ) {
        com.ajalkar.cafe.security.SecurityUtils.requireAdminOrOwner("Only Business Admin / Owner can delete a branch.");
        Long effBusinessId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        CafeBranch branch = branchRepository.findByIdAndBusinessId(id, effBusinessId)
                .orElse(null);
        if (branch == null) {
            return ResponseEntity.notFound().build();
        }

        long branchCount = branchRepository.countByBusinessId(effBusinessId);
        if (branchCount <= 1) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Cannot delete the only remaining branch. At least one branch must remain configured."));
        }

        // Check if this is the primary headquarters branch
        if ("HQ-01".equalsIgnoreCase(branch.getBranchCode())) {
            return ResponseEntity.badRequest().body(ApiResponse.error("The primary headquarters branch (HQ-01) cannot be deleted. You can edit its details or deactivate it."));
        }

        // Clean up or reassign associated users to another branch of this business
        CafeBranch fallbackBranch = branchRepository.findByBusinessId(effBusinessId).stream()
                .filter(b -> !id.equals(b.getId()))
                .findFirst()
                .orElse(null);
        Long fallbackBranchId = fallbackBranch != null ? fallbackBranch.getId() : null;

        List<CafeUser> users = userRepository.findByBusinessId(effBusinessId);
        for (CafeUser u : users) {
            if (id.equals(u.getBranchId())) {
                if ("BRANCH_ADMIN".equalsIgnoreCase(u.getRole())) {
                    userRepository.delete(u);
                } else if (fallbackBranchId != null) {
                    u.setBranchId(fallbackBranchId);
                    userRepository.save(u);
                }
            }
        }

        String bName = branch.getBranchName();
        branchRepository.delete(branch);

        if (realTimeSyncService != null) {
            realTimeSyncService.publishEvent(com.ajalkar.cafe.dto.RealTimeEventDto.builder()
                    .eventType("BRANCH_UPDATED")
                    .businessId(effBusinessId)
                    .branchId(id)
                    .branchName(bName)
                    .entityId(String.valueOf(id))
                    .action("DELETE")
                    .timestamp(System.currentTimeMillis())
                    .message("Branch '" + bName + "' deleted")
                    .build());
        }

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
                .adminPassword(null)
                .createdAt(b.getCreatedAt())
                .build();
    }
}
