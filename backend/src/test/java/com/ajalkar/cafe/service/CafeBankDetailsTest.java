package com.ajalkar.cafe.service;

import com.ajalkar.cafe.dto.CafeSettingRequestDto;
import com.ajalkar.cafe.entity.CafeSetting;
import com.ajalkar.cafe.repository.*;
import com.ajalkar.cafe.security.CafeUserPrincipal;
import com.ajalkar.cafe.service.impl.CafeSettingServiceImpl;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

public class CafeBankDetailsTest {

    private Validator validator;
    private CafeSettingRepository settingRepository;
    private CafeSettingServiceImpl settingService;

    @BeforeEach
    void setUp() {
        ValidatorFactory factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();

        settingRepository = Mockito.mock(CafeSettingRepository.class);
        CafeTableRepository tableRepository = Mockito.mock(CafeTableRepository.class);
        CafeMenuItemRepository menuItemRepository = Mockito.mock(CafeMenuItemRepository.class);
        CafeOrderRepository orderRepository = Mockito.mock(CafeOrderRepository.class);
        CafeKOTRepository kotRepository = Mockito.mock(CafeKOTRepository.class);
        CafeBillRepository billRepository = Mockito.mock(CafeBillRepository.class);
        CafePaymentRepository paymentRepository = Mockito.mock(CafePaymentRepository.class);
        com.ajalkar.cafe.repository.CafeBusinessRepository businessRepository = Mockito.mock(com.ajalkar.cafe.repository.CafeBusinessRepository.class);

        settingService = new CafeSettingServiceImpl(
                settingRepository,
                tableRepository,
                menuItemRepository,
                orderRepository,
                kotRepository,
                billRepository,
                paymentRepository,
                businessRepository
        );
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void mockAuthUser(String username, String role, Long businessId) {
        CafeUserPrincipal principal = CafeUserPrincipal.builder()
                .id(1L)
                .businessId(businessId)
                .branchId(1L)
                .username(username)
                .password("hashedPass")
                .role(role)
                .fullName("Test User")
                .email(username + "@test.com")
                .active(true)
                .build();

        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal,
                "credentials",
                principal.getAuthorities()
        );
        SecurityContextHolder.getContext().setAuthentication(auth);
    }

    @Test
    @DisplayName("Valid Bank Details should pass Bean Validation")
    void testValidBankDetailsPassValidation() {
        CafeSettingRequestDto dto = new CafeSettingRequestDto();
        dto.setBankName("HDFC Bank");
        dto.setAccountHolderName("Rahul Sharma");
        dto.setAccountNumber("123456789012");
        dto.setIfscCode("HDFC0000123");
        dto.setUpiId("cafe@upi");
        dto.setBankPhoneNumber("9876543210");

        Set<ConstraintViolation<CafeSettingRequestDto>> violations = validator.validate(dto);
        assertTrue(violations.isEmpty(), "Valid bank details must have 0 violations");
    }

    @Test
    @DisplayName("Invalid Bank Details should trigger field violations")
    void testInvalidBankDetailsTriggerViolations() {
        CafeSettingRequestDto dto = new CafeSettingRequestDto();
        dto.setAccountHolderName("Dummy123!"); // invalid name
        dto.setAccountNumber("12345"); // too short (must be 9-18 digits)
        dto.setIfscCode("INVALID_IFSC"); // not standard 11 char IFSC
        dto.setUpiId("not-a-upi-id"); // missing @
        dto.setBankPhoneNumber("12345"); // not 10 digits starting with 6-9

        Set<ConstraintViolation<CafeSettingRequestDto>> violations = validator.validate(dto);
        assertEquals(5, violations.size(), "All 5 invalid fields must be flagged with violations");
    }

    @Test
    @DisplayName("Admin / Owner can successfully update Bank Details")
    void testAdminCanUpdateBankDetails() {
        mockAuthUser("admin", "ROLE_ADMIN_OWNER", 1L);

        CafeSetting existing = CafeSetting.builder()
                .id(1L)
                .businessId(1L)
                .restaurantName("AJALKAR Cafe")
                .build();
        when(settingRepository.findByBusinessId(1L)).thenReturn(Optional.of(existing));
        when(settingRepository.save(any(CafeSetting.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CafeSettingRequestDto request = new CafeSettingRequestDto();
        request.setBankName("HDFC Bank");
        request.setAccountHolderName("Rahul Sharma");
        request.setAccountNumber("123456789012");
        request.setIfscCode("hdfc0000123");
        request.setUpiId("cafe@upi");
        request.setBankPhoneNumber("9876543210");

        CafeSetting saved = settingService.updateSettings(1L, request);

        assertNotNull(saved);
        assertEquals("HDFC Bank", saved.getBankName());
        assertEquals("Rahul Sharma", saved.getAccountHolderName());
        assertEquals("123456789012", saved.getAccountNumber());
        assertEquals("HDFC0000123", saved.getIfscCode(), "IFSC must be stored in uppercase");
        assertEquals("cafe@upi", saved.getUpiId());
        assertEquals("9876543210", saved.getBankPhoneNumber());
    }

    @Test
    @DisplayName("Single User can successfully update Bank Details in Single User mode")
    void testSingleUserCanUpdateBankDetails() {
        mockAuthUser("single_operator", "ROLE_SINGLE_USER", 2L);

        CafeSetting existing = CafeSetting.builder()
                .id(2L)
                .businessId(2L)
                .restaurantName("Single Cafe")
                .build();
        when(settingRepository.findByBusinessId(2L)).thenReturn(Optional.of(existing));
        when(settingRepository.save(any(CafeSetting.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CafeSettingRequestDto request = new CafeSettingRequestDto();
        request.setBankName("HDFC Bank");
        request.setAccountHolderName("Rahul Sharma");
        request.setAccountNumber("50100234567890");
        request.setIfscCode("HDFC0000123");
        request.setUpiId("rahul@okaxis");
        request.setBankPhoneNumber("9822334455");

        CafeSetting saved = settingService.updateSettings(2L, request);
        assertNotNull(saved);
        assertEquals("HDFC Bank", saved.getBankName());
        assertEquals("Rahul Sharma", saved.getAccountHolderName());
    }

    @Test
    @DisplayName("Cashier / Non-Admin staff in Multi-User project is forbidden from modifying Bank Details")
    void testCashierForbiddenFromModifyingBankDetails() {
        mockAuthUser("cashier_user", "ROLE_CASHIER", 1L);

        CafeSetting existing = CafeSetting.builder()
                .id(1L)
                .businessId(1L)
                .restaurantName("AJALKAR Cafe")
                .build();
        when(settingRepository.findByBusinessId(1L)).thenReturn(Optional.of(existing));

        CafeSettingRequestDto request = new CafeSettingRequestDto();
        request.setBankName("Malicious Bank Change");
        request.setUpiId("hacker@paytm");

        AccessDeniedException ex = assertThrows(AccessDeniedException.class, () -> {
            settingService.updateSettings(1L, request);
        });
        assertTrue(ex.getMessage().contains("Only Admin / Owner can configure or update Bank Details"));
    }
}
