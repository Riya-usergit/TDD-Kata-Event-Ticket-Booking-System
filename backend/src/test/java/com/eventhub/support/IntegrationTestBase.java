package com.eventhub.support;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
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
