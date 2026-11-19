package com.ajalkar.cafe.service.impl;

import com.ajalkar.cafe.dto.CafeMenuItemRequestDto;
import com.ajalkar.cafe.dto.CafeMenuItemResponseDto;
import com.ajalkar.cafe.dto.RealTimeEventDto;
import com.ajalkar.cafe.entity.CafeMenuItem;
import com.ajalkar.cafe.exception.ResourceNotFoundException;
import com.ajalkar.cafe.repository.CafeMenuItemRepository;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafeMenuItemService;
import com.ajalkar.cafe.service.CafeRealTimeSyncService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CafeMenuItemServiceImpl implements CafeMenuItemService {

    private final CafeMenuItemRepository menuItemRepository;
    private final CafeRealTimeSyncService realTimeSyncService;

    @Override
    @Transactional(readOnly = true)
    public List<CafeMenuItemResponseDto> getAllMenuItems(Long businessId) {
        return getAllMenuItems(businessId, null);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CafeMenuItemResponseDto> getAllMenuItems(Long businessId, Long branchId) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        List<CafeMenuItem> items = menuItemRepository.findByBusinessId(bId);

        if (branchId != null) {
            items = items.stream()
                    .filter(i -> i.getBranchId() == null || i.getBranchId().equals(branchId) || i.getBranchId().equals(1L))
                    .collect(Collectors.toList());
        }

        return items.stream()
                .map(this::mapToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public CafeMenuItemResponseDto getMenuItemById(Long id) {
        CafeMenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cafe menu item not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(item.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to access this menu item");
        }
        return mapToResponseDto(item);
    }

    @Override
    @Transactional
    public CafeMenuItemResponseDto createMenuItem(CafeMenuItemRequestDto dto) {
        Long bId = SecurityUtils.validateAndGetBusinessId(dto.getBusinessId());
        CafeMenuItem menuItem = CafeMenuItem.builder()
                .businessId(bId)
                .branchId(dto.getBranchId())
                .categoryName(dto.getCategoryName())
                .itemName(dto.getItemName())
                .description(dto.getDescription())
                .price(dto.getPrice())
                .vegetarian(dto.getVegetarian())
                .preparationTimeMins(dto.getPreparationTimeMins())
                .available(dto.getAvailable())
                .image(dto.getImage())
                .hsnCode(dto.getHsnCode() != null ? dto.getHsnCode() : "996331")
                .hsnDescription(dto.getHsnDescription())
                .taxRate(dto.getTaxRate() != null ? dto.getTaxRate() : new java.math.BigDecimal("5.00"))
                .taxPreference(dto.getTaxPreference() != null ? dto.getTaxPreference() : "TAXABLE")
                .taxInclusive(dto.getTaxInclusive() != null ? dto.getTaxInclusive() : false)
                .customizations(dto.getCustomizations())
                .build();

        CafeMenuItem saved = menuItemRepository.save(menuItem);
        CafeMenuItemResponseDto response = mapToResponseDto(saved);

        realTimeSyncService.publishEvent(RealTimeEventDto.builder()
                .eventType("MENU_UPDATED")
                .businessId(saved.getBusinessId())
                .branchId(saved.getBranchId())
                .entityId(String.valueOf(saved.getId()))
                .action("CREATE")
                .timestamp(System.currentTimeMillis())
                .message("New item '" + saved.getItemName() + "' added to menu")
                .payload(response)
                .build());

        return response;
    }

    @Override
    @Transactional
    public CafeMenuItemResponseDto updateMenuItem(Long id, CafeMenuItemRequestDto dto) {
        CafeMenuItem menuItem = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cafe menu item not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(menuItem.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to update this menu item");
        }

        Long bId = SecurityUtils.validateAndGetBusinessId(dto.getBusinessId());
        menuItem.setBusinessId(bId);
        if (dto.getBranchId() != null) menuItem.setBranchId(dto.getBranchId());
        menuItem.setCategoryName(dto.getCategoryName());
        menuItem.setItemName(dto.getItemName());
        menuItem.setDescription(dto.getDescription());
        menuItem.setPrice(dto.getPrice());
        menuItem.setVegetarian(dto.getVegetarian());
        menuItem.setPreparationTimeMins(dto.getPreparationTimeMins());
        menuItem.setAvailable(dto.getAvailable());
        menuItem.setImage(dto.getImage());
        if (dto.getHsnCode() != null) menuItem.setHsnCode(dto.getHsnCode());
        if (dto.getHsnDescription() != null) menuItem.setHsnDescription(dto.getHsnDescription());
        if (dto.getTaxRate() != null) menuItem.setTaxRate(dto.getTaxRate());
        if (dto.getTaxPreference() != null) menuItem.setTaxPreference(dto.getTaxPreference());
        if (dto.getTaxInclusive() != null) menuItem.setTaxInclusive(dto.getTaxInclusive());
        if (dto.getCustomizations() != null) menuItem.setCustomizations(dto.getCustomizations());

        CafeMenuItem updated = menuItemRepository.save(menuItem);
        CafeMenuItemResponseDto response = mapToResponseDto(updated);

        realTimeSyncService.publishEvent(RealTimeEventDto.builder()
                .eventType("MENU_UPDATED")
                .businessId(updated.getBusinessId())
                .branchId(updated.getBranchId())
                .entityId(String.valueOf(updated.getId()))
                .action("UPDATE")
                .timestamp(System.currentTimeMillis())
                .message("Menu item '" + updated.getItemName() + "' updated")
                .payload(response)
                .build());

        return response;
    }

    @Override
    @Transactional
    public void deleteMenuItem(Long id) {
        CafeMenuItem menuItem = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cafe menu item not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(menuItem.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to delete this menu item");
        }
        Long bizId = menuItem.getBusinessId();
        Long brId = menuItem.getBranchId();
        String name = menuItem.getItemName();
        menuItemRepository.delete(menuItem);

        realTimeSyncService.publishEvent(RealTimeEventDto.builder()
                .eventType("MENU_UPDATED")
                .businessId(bizId)
                .branchId(brId)
                .entityId(String.valueOf(id))
                .action("DELETE")
                .timestamp(System.currentTimeMillis())
                .message("Menu item '" + name + "' removed")
                .build());
    }

    @Override
    @Transactional
    public CafeMenuItemResponseDto updateAvailability(Long id, Boolean available) {
        CafeMenuItem menuItem = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Cafe menu item not found with id: " + id));
        Long authBizId = SecurityUtils.getCurrentBusinessId();
        if (authBizId != null && !authBizId.equals(menuItem.getBusinessId())) {
            throw new AccessDeniedException("Access denied: You do not have permission to modify this menu item");
        }
        menuItem.setAvailable(available);
        CafeMenuItem updated = menuItemRepository.save(menuItem);
        CafeMenuItemResponseDto response = mapToResponseDto(updated);

        realTimeSyncService.publishEvent(RealTimeEventDto.builder()
                .eventType("MENU_UPDATED")
                .businessId(updated.getBusinessId())
                .branchId(updated.getBranchId())
                .entityId(String.valueOf(updated.getId()))
                .action("UPDATE")
                .timestamp(System.currentTimeMillis())
                .message("'" + updated.getItemName() + "' marked " + (Boolean.TRUE.equals(available) ? "Available" : "Sold Out"))
                .payload(response)
                .build());

        return response;
    }

    private CafeMenuItemResponseDto mapToResponseDto(CafeMenuItem item) {
        return CafeMenuItemResponseDto.builder()
                .id(item.getId())
                .businessId(item.getBusinessId())
                .branchId(item.getBranchId())
                .categoryName(item.getCategoryName())
                .itemName(item.getItemName())
                .description(item.getDescription())
                .price(item.getPrice())
                .vegetarian(item.getVegetarian())
                .preparationTimeMins(item.getPreparationTimeMins())
                .available(item.getAvailable())
                .image(item.getImage())
                .hsnCode(item.getHsnCode() != null ? item.getHsnCode() : "996331")
                .hsnDescription(item.getHsnDescription())
                .taxRate(item.getTaxRate() != null ? item.getTaxRate() : new java.math.BigDecimal("5.00"))
                .taxPreference(item.getTaxPreference() != null ? item.getTaxPreference() : "TAXABLE")
                .taxInclusive(item.getTaxInclusive() != null ? item.getTaxInclusive() : false)
                .customizations(item.getCustomizations())
                .build();
    }
}
