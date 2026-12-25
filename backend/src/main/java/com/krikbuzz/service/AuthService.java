package com.krikbuzz.service;

import com.krikbuzz.dto.AuthDtos.AuthResponse;
import com.krikbuzz.dto.AuthDtos.LoginRequest;
import com.krikbuzz.dto.AuthDtos.SignupRequest;
import com.krikbuzz.dto.AuthDtos.UserView;
import com.krikbuzz.entity.User;
import com.krikbuzz.exception.ApiException;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.security.JwtService;
import com.krikbuzz.security.Role;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_EXISTS",
                "An account with this email already exists. Please log in.");
        }

        // Security rule: NEVER trust role from request body; public signups are always FAN
        User user = new User(
            request.name().trim(),
            email,
            passwordEncoder.encode(request.password()),
            Role.FAN
        );
        user = userRepository.save(user);

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toView(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password"));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Invalid email or password");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toView(user));
    }

    public UserView toView(User user) {
        return new UserView(user.getId(), user.getName(), user.getEmail(), user.getRole().label());
    }
}
