package com.krikbuzz.config;

import com.krikbuzz.entity.User;
import com.krikbuzz.repository.UserRepository;
import com.krikbuzz.security.Role;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;
    private final String fanEmail;
    private final String fanPassword;
    private final String fanName;

    public DataInitializer(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        @Value("${app.seed.admin-email}") String adminEmail,
        @Value("${app.seed.admin-password}") String adminPassword,
        @Value("${app.seed.admin-name}") String adminName,
        @Value("${app.seed.fan-email}") String fanEmail,
        @Value("${app.seed.fan-password}") String fanPassword,
        @Value("${app.seed.fan-name}") String fanName
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
        this.fanEmail = fanEmail;
        this.fanPassword = fanPassword;
        this.fanName = fanName;
    }

    @Override
    public void run(String... args) {
        syncDemoUser(adminName, adminEmail, adminPassword, Role.ADMIN);
        syncDemoUser(fanName, fanEmail, fanPassword, Role.FAN);
    }

    /** Creates the account, or updates its password when the configured one has changed. */
    private void syncDemoUser(String name, String email, String rawPassword, Role role) {
        if (rawPassword.isBlank()) {
            log.warn("No password configured for the demo {} account; skipping it", role);
            return;
        }
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            userRepository.save(new User(name, email.toLowerCase(), passwordEncoder.encode(rawPassword), role));
            log.info("Seeded {} account: {}", role, email);
        } else if (user.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
            log.info("Updated the password of {} account: {}", role, email);
        }
    }
}
