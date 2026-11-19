package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafeMenuItemRequestDto;
import com.ajalkar.cafe.dto.CafeMenuItemResponseDto;

import java.util.List;

public interface CafeMenuItemService {
    List<CafeMenuItemResponseDto> getAllMenuItems(Long businessId);
    List<CafeMenuItemResponseDto> getAllMenuItems(Long businessId, Long branchId);
    CafeMenuItemResponseDto getMenuItemById(Long id);
    CafeMenuItemResponseDto createMenuItem(CafeMenuItemRequestDto requestDto);
    CafeMenuItemResponseDto updateMenuItem(Long id, CafeMenuItemRequestDto requestDto);
    void deleteMenuItem(Long id);
    CafeMenuItemResponseDto updateAvailability(Long id, Boolean available);
}
