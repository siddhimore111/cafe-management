package com.ajalkar.cafe.controller;

import com.ajalkar.cafe.dto.CafeKOTResponseDto;
import com.ajalkar.cafe.dto.SendKotRequestDto;
import com.ajalkar.cafe.dto.SendKotResponseDto;
import com.ajalkar.cafe.dto.UpdateStatusRequestDto;
import com.ajalkar.cafe.entity.CafeKOT;
import com.ajalkar.cafe.security.SecurityUtils;
import com.ajalkar.cafe.service.CafeKOTService;
import com.ajalkar.cafe.service.CafeOrderService;
import com.ajalkar.cafe.util.CafeMapper;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/cafe/kots")
@RequiredArgsConstructor
public class CafeKOTController {

    private final CafeKOTService kotService;
    private final CafeOrderService orderService;

    @GetMapping
    public ResponseEntity<List<CafeKOTResponseDto>> getKOTs(
            @RequestParam(required = false) Long businessId,
            @RequestParam(required = false) Long branchId,
            @RequestParam(required = false) String station,
            @RequestParam(required = false) String status) {
        Long bId = SecurityUtils.validateAndGetBusinessId(businessId);
        Long effBranchId = SecurityUtils.resolveEffectiveBranchId(branchId);
        List<CafeKOT> kots = kotService.getAllKOTs(bId, station, status);
        if (effBranchId != null) {
            kots = kots.stream()
                    .filter(k -> {
                        Long br = k.getBranchId() != null ? k.getBranchId() : 1L;
                        return effBranchId.equals(br);
                    })
                    .collect(Collectors.toList());
        }
        return ResponseEntity.ok(kots.stream().map(CafeMapper::mapToKOTDto).collect(Collectors.toList()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<CafeKOTResponseDto> getKOTById(@PathVariable String id) {
        try {
            return ResponseEntity.ok(CafeMapper.mapToKOTDto(kotService.getKOTById(id)));
        } catch (org.springframework.security.access.AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            return ResponseEntity.noContent().build();
        }
    }

    @PostMapping("/send")
    public ResponseEntity<SendKotResponseDto> sendKOT(@Valid @RequestBody SendKotRequestDto request) {
        if (request.getBusinessId() != null) {
            request.setBusinessId(SecurityUtils.validateAndGetBusinessId(request.getBusinessId()));
        }
        return ResponseEntity.ok(orderService.sendKOT(request));
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<CafeKOTResponseDto> updateKotStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateStatusRequestDto request) {
        return ResponseEntity.ok(CafeMapper.mapToKOTDto(kotService.updateKOTStatus(id, request.getStatus())));
    }
}
