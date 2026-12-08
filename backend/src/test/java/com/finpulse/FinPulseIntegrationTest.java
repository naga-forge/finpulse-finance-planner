package com.finpulse;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
        "spring.datasource.url=jdbc:h2:mem:finpulse_test;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class FinPulseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void unauthenticatedDashboardRequestIsRejected() throws Exception {
        mockMvc.perform(get("/api/dashboard/summary"))
                .andExpect(status().isForbidden());
    }

    @Test
    void adminEndpointsAreRestrictedToAdminRoleOnly() throws Exception {
        String userToken = registerAndGetToken("Regular User", "regular@test.in", "Pass@123");

        // Regular user must get 403 Forbidden on /api/admin/**
        mockMvc.perform(get("/api/admin/overview")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // Admin login must succeed and access /api/admin/overview
        String adminLoginBody = """
                {
                  "email": "admin@finpulse.local",
                  "password": "ChangeMe@123"
                }
                """;
        MvcResult adminRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminLoginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role", is("ADMIN")))
                .andReturn();

        String adminToken = objectMapper.readTree(adminRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/admin/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers", greaterThanOrEqualTo(1)));
    }

    @Test
    void usersAreStrictlyIsolatedFromOtherUsersData() throws Exception {
        String tokenA = registerAndGetToken("Alice Tester", "alice@test.in", "Pass@123");
        String tokenB = registerAndGetToken("Bob Tester", "bob@test.in", "Pass@123");

        String txPayload = """
                {
                  "type": "EXPENSE",
                  "amount": 950,
                  "category": "Food",
                  "source": "Alice Lunch",
                  "paymentMethod": "UPI",
                  "transactionDate": "%s",
                  "notes": "Private",
                  "recurring": false
                }
                """.formatted(LocalDate.now());

        MvcResult created = mockMvc.perform(post("/api/transactions")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(txPayload))
                .andExpect(status().isOk())
                .andReturn();

        long txId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // Bob should not be able to delete Alice's transaction
        mockMvc.perform(delete("/api/transactions/" + txId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isBadRequest());

        // Bob's transaction list must remain empty
        mockMvc.perform(get("/api/transactions")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void crossing80PercentBudgetTriggersNotification() throws Exception {
        String token = registerAndGetToken("Budget User", "budget@test.in", "Pass@123");
        LocalDate now = LocalDate.now();

        String budgetPayload = """
                {
                  "category": "Food",
                  "monthlyLimit": 1000,
                  "month": %d,
                  "year": %d
                }
                """.formatted(now.getMonthValue(), now.getYear());

        mockMvc.perform(post("/api/budgets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(budgetPayload))
                .andExpect(status().isOk());

        String expensePayload = """
                {
                  "type": "EXPENSE",
                  "amount": 850,
                  "category": "Food",
                  "paymentMethod": "UPI",
                  "transactionDate": "%s"
                }
                """.formatted(now);

        mockMvc.perform(post("/api/transactions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(expensePayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[?(@.type=='BUDGET_WARNING')]", not(empty())));
    }

    private String registerAndGetToken(String name, String email, String password) throws Exception {
        String body = """
                {
                  "fullName": "%s",
                  "email": "%s",
                  "password": "%s"
                }
                """.formatted(name, email, password);

        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        return node.get("token").asText();
    }
}
