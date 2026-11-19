package com.ajalkar.cafe;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class CafeHttpErrorHandlingTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @DisplayName("HTTP 401: Unauthenticated request must return 401 Unauthorized")
    void test401Unauthorized() throws Exception {
        mockMvc.perform(get("/api/cafe/orders"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.error").value("Unauthorized"));
    }

    @Test
    @WithMockUser(username = "staff_member", roles = {"WAITER"})
    @DisplayName("HTTP 403: User with insufficient role must receive 403 Forbidden on admin resource")
    void test403Forbidden() throws Exception {
        mockMvc.perform(get("/api/owner/branches"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.error").value("Forbidden"));
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("HTTP 400: Malformed JSON or invalid body must return 400 Bad Request")
    void test400BadRequestMalformedJson() throws Exception {
        mockMvc.perform(post("/api/cafe/orders/send-kot")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{ bad_json: broken "))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("HTTP 404: Non-existent menu item ID must return 404 Not Found")
    void test404NotFound() throws Exception {
        mockMvc.perform(get("/api/cafe/menu-items/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    @WithMockUser(username = "admin", roles = {"ADMIN"})
    @DisplayName("HTTP 405: Unsupported HTTP method must return 405 Method Not Allowed")
    void test405MethodNotAllowed() throws Exception {
        mockMvc.perform(patch("/api/cafe/tables"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.status").value(405));
    }
}
