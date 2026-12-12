package com.eventhub.config;

import com.zaxxer.hikari.HikariDataSource;
import org.springframework.boot.autoconfigure.orm.jpa.HibernatePropertiesCustomizer;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.net.URI;

/**
 * Configures a persistent SQLite file database by default or PostgreSQL when DATABASE_URL is provided.
 */
@Configuration
public class DataSourceConfig {

    @Bean
    public DataSource dataSource(AppProperties props) {
        ParsedDataSource spec = parseDatabaseUrl(props.databaseUrl());
        HikariDataSource ds = DataSourceBuilder.create()
                .type(HikariDataSource.class)
                .url(spec.jdbcUrl())
                .username(spec.username())
                .password(spec.password())
                .build();
        if (spec.jdbcUrl().startsWith("jdbc:sqlite:")) {
            ds.setMaximumPoolSize(1);
            ds.setConnectionInitSql("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;");
        }
        return ds;
    }

    @Bean
    public HibernatePropertiesCustomizer hibernatePropertiesCustomizer(AppProperties props) {
        return hibernateProperties -> {
            ParsedDataSource spec = parseDatabaseUrl(props.databaseUrl());
            if (spec.jdbcUrl().startsWith("jdbc:sqlite:")) {
                hibernateProperties.put(
                        "hibernate.dialect",
                        "org.hibernate.community.dialect.SQLiteDialect"
                );
            }
        };
    }

    public static ParsedDataSource parseDatabaseUrl(String rawUrl) {
        String url = rawUrl == null || rawUrl.isBlank()
                ? "sqlite:./event_booking.db"
                : rawUrl.trim();

        if (url.startsWith("jdbc:sqlite:")) {
            return new ParsedDataSource(url, null, null);
        }
        if (url.startsWith("sqlite:///")) {
            return new ParsedDataSource("jdbc:sqlite:" + url.substring("sqlite:///".length()), null, null);
        }
        if (url.startsWith("sqlite:")) {
            return new ParsedDataSource("jdbc:" + url, null, null);
        }
        if (url.startsWith("jdbc:postgresql:")) {
            return new ParsedDataSource(url, null, null);
        }
        if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
            URI uri = URI.create(url);
            String host = uri.getHost();
            int port = uri.getPort() > 0 ? uri.getPort() : 5432;
            String path = uri.getPath() == null ? "" : uri.getPath();
            String query = uri.getQuery() != null ? "?" + uri.getQuery() : "";
            String jdbcUrl = "jdbc:postgresql://" + host + ":" + port + path + query;

            String username = null;
            String password = null;
            if (uri.getUserInfo() != null && !uri.getUserInfo().isEmpty()) {
                String[] parts = uri.getUserInfo().split(":", 2);
                username = parts[0];
                password = parts.length > 1 ? parts[1] : "";
            }
            return new ParsedDataSource(jdbcUrl, username, password);
        }
        return new ParsedDataSource(url, null, null);
    }

    public record ParsedDataSource(String jdbcUrl, String username, String password) {}
}
