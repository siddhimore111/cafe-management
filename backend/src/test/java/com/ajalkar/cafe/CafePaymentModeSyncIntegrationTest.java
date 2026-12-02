package com.ajalkar.cafe;

import com.ajalkar.cafe.dto.CafePaymentMethodItemDto;
import com.ajalkar.cafe.dto.CafeSettingRequestDto;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin", roles = {"ADMIN"})
class CafePaymentModeSyncIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void testPaymentMethodItemsPersistAndSyncWithRealtimeEvent() throws Exception {
        long beforeTs = System.currentTimeMillis() - 100;

        CafeSettingRequestDto req = new CafeSettingRequestDto();
        req.setPaymentMethodItems(List.of(
                CafePaymentMethodItemDto.builder().id("cash").name("Cash").enabled(true).isCustom(false).build(),
                CafePaymentMethodItemDto.builder().id("upi").name("UPI / QR").enabled(true).isCustom(false).build(),
                CafePaymentMethodItemDto.builder().id("card").name("Card").enabled(false).isCustom(false).build(),
                CafePaymentMethodItemDto.builder().id("method_sodexo").name("Sodexo / Meal Card").enabled(true).isCustom(true).build(),
                CafePaymentMethodItemDto.builder().id("method_gift").name("Gift Card").enabled(false).isCustom(true).build()
        ));

        String putResp = mockMvc.perform(put("/api/cafe/settings")
                        .param("businessId", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cashEnabled", is(true)))
                .andExpect(jsonPath("$.upiEnabled", is(true)))
                .andExpect(jsonPath("$.cardEnabled", is(false)))
                .andExpect(jsonPath("$.paymentMethodItems", hasSize(5)))
                .andExpect(jsonPath("$.paymentMethods", contains("Cash", "UPI / QR", "Sodexo / Meal Card")))
                .andReturn().getResponse().getContentAsString();

        JsonNode putJson = objectMapper.readTree(putResp);
        assertFalse(putJson.get("cardEnabled").asBoolean(), "Custom Sodexo / Meal Card must not flip default cardEnabled=true");
        assertTrue(putJson.get("paymentMethodItems").get(3).get("isCustom").asBoolean());

        // Verify GET returns the exact persisted list including disabled custom items
        mockMvc.perform(get("/api/cafe/settings").param("businessId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentMethodItems", hasSize(5)))
                .andExpect(jsonPath("$.paymentMethodItems[4].name", is("Gift Card")))
                .andExpect(jsonPath("$.paymentMethodItems[4].enabled", is(false)))
                .andExpect(jsonPath("$.onlinePaymentMethods", contains("Cash", "UPI / QR", "Sodexo / Meal Card")));

        // Verify deletion also persists across GET (deleting default Cash & custom Gift Card)
        CafeSettingRequestDto deleteReq = new CafeSettingRequestDto();
        deleteReq.setPaymentMethodItems(List.of(
                CafePaymentMethodItemDto.builder().id("upi").name("UPI / QR").enabled(true).isCustom(false).build(),
                CafePaymentMethodItemDto.builder().id("method_sodexo").name("Sodexo / Meal Card").enabled(true).isCustom(true).build()
        ));

        mockMvc.perform(put("/api/cafe/settings")
                        .param("businessId", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(deleteReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cashEnabled", is(false)))
                .andExpect(jsonPath("$.upiEnabled", is(true)))
                .andExpect(jsonPath("$.cardEnabled", is(false)))
                .andExpect(jsonPath("$.paymentMethodItems", hasSize(2)));

        mockMvc.perform(get("/api/cafe/settings").param("businessId", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentMethodItems", hasSize(2)))
                .andExpect(jsonPath("$.paymentMethods", contains("UPI / QR", "Sodexo / Meal Card")));

        // Verify SETTINGS_UPDATED realtime poll event is emitted with paymentMethodItems
        String pollResp = mockMvc.perform(get("/api/realtime/poll")
                        .param("businessId", "1")
                        .param("since", String.valueOf(beforeTs)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        assertTrue(pollResp.contains("SETTINGS_UPDATED"), "Realtime poll must contain SETTINGS_UPDATED event");
        assertTrue(pollResp.contains("Sodexo / Meal Card"), "Realtime payload must carry updated payment modes");

        // Restore clean default 3 methods so H2 test state remains standard
        CafeSettingRequestDto restoreReq = new CafeSettingRequestDto();
        restoreReq.setPaymentMethodItems(List.of(
                CafePaymentMethodItemDto.builder().id("cash").name("Cash").enabled(true).isCustom(false).build(),
                CafePaymentMethodItemDto.builder().id("upi").name("UPI").enabled(true).isCustom(false).build(),
                CafePaymentMethodItemDto.builder().id("card").name("Card").enabled(true).isCustom(false).build()
        ));
        mockMvc.perform(put("/api/cafe/settings")
                        .param("businessId", "1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(restoreReq)))
                .andExpect(status().isOk());
    }
}
