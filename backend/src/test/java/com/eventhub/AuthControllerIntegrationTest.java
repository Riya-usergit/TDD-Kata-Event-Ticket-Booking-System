package com.eventhub;

import com.eventhub.support.IntegrationTestBase;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;

import static org.hamcrest.Matchers.containsStringIgnoringCase;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasKey;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class AuthControllerIntegrationTest extends IntegrationTestBase {

    @Test
    void healthCheckReturnsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void registerUserSuccessReturnsJwtAndStandardRole() throws Exception {
        String body = """
                {
                  "name": "Alice Johnson",
                  "email": "alice@example.com",
                  "password": "Password123!"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.access_token").isNotEmpty())
                .andExpect(jsonPath("$.token_type").value("bearer"))
                .andExpect(jsonPath("$.user.email").value("alice@example.com"))
                .andExpect(jsonPath("$.user.name").value("Alice Johnson"))
                .andExpect(jsonPath("$.user.role").value("user"))
                .andExpect(jsonPath("$.user", not(hasKey("password"))))
                .andExpect(jsonPath("$.user", not(hasKey("hashed_password"))));
    }

    @Test
    void registerDuplicateEmailCaseInsensitiveRejectedWith409() throws Exception {
        String first = """
                {
                  "name": "Alice Johnson",
                  "email": "Alice@Example.com",
                  "password": "Password123!"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(first))
                .andExpect(status().isCreated());

        String second = """
                {
                  "name": "Alice Two",
                  "email": "alice@example.com",
                  "password": "AnotherPassword1!"
                }
                """;
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(second))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsStringIgnoringCase("already registered")));
    }

    @Test
    void registerValidationRejectsBadEmailShortPasswordAndBlankName() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Bob","email":"not-an-email","password":"Password123!"}
                                """))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Bob","email":"bob@example.com","password":"123"}
                                """))
                .andExpect(status().isUnprocessableEntity());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"   ","email":"bob@example.com","password":"Password123!"}
                                """))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void registerCannotEscalateToAdmin() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Sneaky User",
                                  "email": "sneaky@example.com",
                                  "password": "Password123!",
                                  "role": "admin"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("user"));
    }

    @Test
    void loginSuccessAndMeEndpointReturnsUserProfile() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Charlie","email":"charlie@example.com","password":"SecretPass99"}
                                """))
                .andExpect(status().isCreated());

        var loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"CHARLIE@example.com","password":"SecretPass99"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("charlie@example.com"))
                .andReturn();

        JsonNode json = readJson(loginResult);
        String token = json.get("access_token").asText();

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("charlie@example.com"))
                .andExpect(jsonPath("$.name").value("Charlie"));
    }

    @Test
    void loginInvalidCredentialsReturns401() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Charlie","email":"charlie@example.com","password":"SecretPass99"}
                                """))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"charlie@example.com","password":"WrongPassword"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"nobody@example.com","password":"SecretPass99"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void meEndpointRequiresValidBearerToken() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/auth/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());
    }
}
