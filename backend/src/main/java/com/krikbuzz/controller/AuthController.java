package com.krikbuzz.controller;

import com.krikbuzz.dto.AuthDtos.AuthResponse;
import com.krikbuzz.dto.AuthDtos.LoginRequest;
import com.krikbuzz.dto.AuthDtos.SignupRequest;
import com.krikbuzz.dto.AuthDtos.UserView;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.security.CustomUserDetailsService.AuthenticatedUser;
import com.krikbuzz.service.AuthService;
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

    @PostMapping("/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse signup(@Valid @RequestBody SignupRequest request) {
        return authService.signup(request);
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public UserView me(@AuthenticationPrincipal AuthenticatedUser user) {
        if (user == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication required");
        }
        return new UserView(user.getId(), user.getName(), user.getEmail(), user.getRole().label());
    }
}
