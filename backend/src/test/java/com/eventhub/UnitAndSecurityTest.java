package com.eventhub;

import com.eventhub.config.AppProperties;
import com.eventhub.config.DataSourceConfig;
import com.eventhub.security.JwtService;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class UnitAndSecurityTest {

    @Test
    void parseDatabaseUrlSupportsSqliteAndRenderPostgres() {
        var sqlite = DataSourceConfig.parseDatabaseUrl("sqlite:./event_booking.db");
        assertEquals("jdbc:sqlite:./event_booking.db", sqlite.jdbcUrl());

        var pg = DataSourceConfig.parseDatabaseUrl("postgres://user:pass@db.render.com:5432/eventhub");
        assertEquals("jdbc:postgresql://db.render.com:5432/eventhub", pg.jdbcUrl());
        assertEquals("user", pg.username());
        assertEquals("pass", pg.password());
    }

    @Test
    void jwtServiceCreatesAndValidatesTokens() {
        AppProperties props = new AppProperties(
                "sqlite:./test.db",
                "unit-test-secret-key-32-bytes-min",
                60,
                "Admin",
                "admin@eventhub.com",
                "Admin@123",
                "http://localhost:5173",
                false
        );
        JwtService jwtService = new JwtService(props);
        String token = jwtService.createAccessToken(42L, "unit@example.com", "admin");

        Claims claims = jwtService.parseToken(token);
        assertNotNull(claims);
        assertEquals("42", claims.getSubject());
        assertEquals("unit@example.com", claims.get("email"));
        assertEquals("admin", claims.get("role"));

        assertNull(jwtService.parseToken("invalid.jwt.token"));
    }
}
