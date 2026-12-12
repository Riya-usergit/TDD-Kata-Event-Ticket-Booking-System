package com.eventhub.dto;

import com.eventhub.entity.User;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class AuthDtos {

    private AuthDtos() {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record RegisterRequest(
            @NotBlank(message = "Name cannot be blank.")
            @Size(max = 120, message = "Name must be at most 120 characters.")
            String name,

            @NotBlank(message = "Email is required.")
            @Email(message = "Invalid email address.")
            String email,

            @NotBlank(message = "Password is required.")
            @Size(min = 6, max = 128, message = "Password must be between 6 and 128 characters.")
            String password
    ) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record LoginRequest(
            @NotBlank(message = "Email is required.")
            @Email(message = "Invalid email address.")
            String email,

            @NotBlank(message = "Password is required.")
            String password
    ) {}

    public record UserRead(
            Long id,
            String name,
            String email,
            String role,
            @JsonProperty("created_at") Instant createdAt
    ) {
        public static UserRead from(User user) {
            return new UserRead(
                    user.getId(),
                    user.getName(),
                    user.getEmail(),
                    user.getRole(),
                    user.getCreatedAt()
            );
        }
    }

    public record AuthResponse(
            @JsonProperty("access_token") String accessToken,
            @JsonProperty("token_type") String tokenType,
            UserRead user
    ) {}
}
