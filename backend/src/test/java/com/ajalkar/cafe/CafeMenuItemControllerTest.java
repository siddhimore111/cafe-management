package com.ajalkar.cafe;

import com.ajalkar.cafe.dto.CafeMenuAvailabilityRequestDto;
import com.ajalkar.cafe.dto.CafeMenuItemRequestDto;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@WithMockUser(username = "admin", roles = {"ADMIN"})
class CafeMenuItemControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void testGetEmptyMenuItems() throws Exception {
        mockMvc.perform(get("/api/cafe/menu-items")
                        .contentType(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$", is(instanceOf(List.class))));
    }

    @Test
    void testCreateGetUpdatePatchDeleteMenuItemWorkflow() throws Exception {
        CafeMenuItemRequestDto createDto = CafeMenuItemRequestDto.builder()
                .businessId(1L)
                .categoryName("COFFEE")
                .itemName("Hazelnut Cold Coffee")
                .description("Espresso with hazelnut and creamy milk")
                .price(new BigDecimal("180.00"))
                .vegetarian(true)
                .preparationTimeMins(4)
                .available(true)
                .build();

        String responseBody = mockMvc.perform(post("/api/cafe/menu-items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createDto)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.itemName", is("Hazelnut Cold Coffee")))
                .andExpect(jsonPath("$.categoryName", is("COFFEE")))
                .andExpect(jsonPath("$.price", is(180.00)))
                .andReturn().getResponse().getContentAsString();

        Number idNumber = com.jayway.jsonpath.JsonPath.read(responseBody, "$.id");
        Long id = idNumber.longValue();

        // 2. GET by ID
        mockMvc.perform(get("/api/cafe/menu-items/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemName", is("Hazelnut Cold Coffee")));

        // 3. PATCH availability to false
        CafeMenuAvailabilityRequestDto availDto = CafeMenuAvailabilityRequestDto.builder()
                .available(false)
                .build();

        mockMvc.perform(patch("/api/cafe/menu-items/" + id + "/availability")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(availDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available", is(false)));

        // 4. PUT update item
        createDto.setItemName("Artisan Hazelnut Cold Coffee");
        createDto.setPrice(new BigDecimal("190.00"));
        mockMvc.perform(put("/api/cafe/menu-items/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createDto)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemName", is("Artisan Hazelnut Cold Coffee")))
                .andExpect(jsonPath("$.price", is(190.00)));

        // 5. DELETE item
        mockMvc.perform(delete("/api/cafe/menu-items/" + id))
                .andExpect(status().isNoContent());

        // 6. Verify 404 after delete
        mockMvc.perform(get("/api/cafe/menu-items/" + id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)))
                .andExpect(jsonPath("$.message", containsString("not found")));
    }

    @Test
    void testValidationFailure() throws Exception {
        // Missing required fields
        CafeMenuItemRequestDto invalidDto = CafeMenuItemRequestDto.builder()
                .itemName("")
                .price(new BigDecimal("-10.00"))
                .build();

        mockMvc.perform(post("/api/cafe/menu-items")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidDto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status", is(400)))
                .andExpect(jsonPath("$.validationErrors", notNullValue()));
    }
}
