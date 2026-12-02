package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafeMenuAvailabilityRequestDto;
import com.ajalkar.cafe.dto.CafeMenuItemRequestDto;
import com.ajalkar.cafe.dto.CafeMenuItemResponseDto;
import com.ajalkar.cafe.service.CafeMenuItemService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/cafe/menu-items", "/api/cafe/menu"})
@RequiredArgsConstructor
public class CafeMenuItemController {

    private final CafeMenuItemService menuItemService;

    @GetMapping
    public ResponseEntity<List<CafeMenuItemResponseDto>> getMenuItems(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String category) {
        Long bId = com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafeMenuItemResponseDto> items = menuItemService.getAllMenuItems(bId, branchId);
        if (category != null && !category.equalsIgnoreCase("ALL")) {
            items = items.stream()
                    .filter(i -> i.getCategoryName() != null && i.getCategoryName().equalsIgnoreCase(category))
                    .toList();
        }
        return ResponseEntity.ok(items);
    }

    @GetMapping("/{id}")
    public ResponseEntity<CafeMenuItemResponseDto> getMenuItemById(@PathVariable Long id) {
        CafeMenuItemResponseDto item = menuItemService.getMenuItemById(id);
        return ResponseEntity.ok(item);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'USER')")
    @PostMapping
    public ResponseEntity<CafeMenuItemResponseDto> createMenuItem(
            @Valid @RequestBody CafeMenuItemRequestDto requestDto) {
        requestDto.setBusinessId(com.ajalkar.cafe.security.SecurityUtils.validateAndGetBusinessId(requestDto.getBusinessId()));
        CafeMenuItemResponseDto created = menuItemService.createMenuItem(requestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'USER')")
    @PutMapping("/{id}")
    public ResponseEntity<CafeMenuItemResponseDto> updateMenuItem(
            @PathVariable Long id,
            @Valid @RequestBody CafeMenuItemRequestDto requestDto) {
        CafeMenuItemResponseDto updated = menuItemService.updateMenuItem(id, requestDto);
        return ResponseEntity.ok(updated);
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'USER')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMenuItem(@PathVariable Long id) {
        menuItemService.deleteMenuItem(id);
        return ResponseEntity.noContent().build();
    }

    @PreAuthorize("hasAnyRole('ADMIN', 'OWNER', 'MANAGER', 'CAFE_ADMIN', 'BRANCH_ADMIN', 'KITCHEN', 'USER')")
    @PatchMapping("/{id}/availability")
    public ResponseEntity<CafeMenuItemResponseDto> updateAvailability(
            @PathVariable Long id,
            @Valid @RequestBody CafeMenuAvailabilityRequestDto requestDto) {
        CafeMenuItemResponseDto updated = menuItemService.updateAvailability(id, requestDto.getAvailable());
        return ResponseEntity.ok(updated);
    }
}
