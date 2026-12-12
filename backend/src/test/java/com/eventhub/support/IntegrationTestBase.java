package com.eventhub.support;

import com.eventhub.entity.User;
import com.eventhub.repository.UserRepository;
import com.eventhub.security.JwtService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.nio.file.Files;
import java.nio.file.Path;

@SpringBootTest
@AutoConfigureMockMvc
public abstract class IntegrationTestBase {

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper objectMapper;

    @Autowired
    protected UserRepository userRepository;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    @Autowired
    protected JwtService jwtService;

    protected String createUserAndBearer(String name, String email, String role) {
        User user = userRepository.save(new User(name, email, passwordEncoder.encode("Pass123!"), role));
        return "Bearer " + jwtService.createAccessToken(user.getId(), user.getEmail(), user.getRole());
    }

    @DynamicPropertySource
    static void registerDynamicProperties(DynamicPropertyRegistry registry) throws Exception {
        Path tempDir = Files.createTempDirectory("eventhub-test-");
        Path dbFile = tempDir.resolve("test_event_booking.db");
        dbFile.toFile().deleteOnExit();
        tempDir.toFile().deleteOnExit();
        registry.add("app.database-url", () -> "sqlite:" + dbFile.toAbsolutePath());
        registry.add("app.seed-on-startup", () -> "false");
        registry.add("app.jwt-secret-key", () -> "test-secret-key-for-junit-hs256-32-bytes-minimum");
    }

    protected JsonNode readJson(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }
}
