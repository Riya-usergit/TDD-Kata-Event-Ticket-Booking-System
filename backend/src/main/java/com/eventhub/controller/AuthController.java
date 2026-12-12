package com.eventhub.controller;

import com.eventhub.dto.AuthDtos.AuthResponse;
import com.eventhub.dto.AuthDtos.LoginRequest;
import com.eventhub.dto.AuthDtos.RegisterRequest;
import com.eventhub.dto.AuthDtos.UserRead;
import com.eventhub.security.UserPrincipal;
import com.eventhub.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UserRead me(@AuthenticationPrincipal UserPrincipal principal) {
        return UserRead.from(principal.getUser());
    }
}
