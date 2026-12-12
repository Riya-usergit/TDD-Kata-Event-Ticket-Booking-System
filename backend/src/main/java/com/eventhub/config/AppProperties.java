package com.eventhub.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.Arrays;
import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        String databaseUrl,
        String jwtSecretKey,
        long accessTokenExpireMinutes,
        String defaultAdminName,
        String defaultAdminEmail,
        String defaultAdminPassword,
        String corsOrigins,
        boolean seedOnStartup
) {
    public List<String> corsOriginList() {
        if (corsOrigins == null || corsOrigins.isBlank()) {
            return List.of("http://localhost:5173", "http://127.0.0.1:5173");
        }
        return Arrays.stream(corsOrigins.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
