package com.krikbuzz.security;

import com.krikbuzz.entity.User;
import com.krikbuzz.repository.UserRepository;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public CustomUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        User user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));
        return new AuthenticatedUser(user);
    }

    public static class AuthenticatedUser implements UserDetails {
        private final Long id;
        private final String name;
        private final String email;
        private final String passwordHash;
        private final Role role;

        public AuthenticatedUser(User user) {
            this.id = user.getId();
            this.name = user.getName();
            this.email = user.getEmail();
            this.passwordHash = user.getPasswordHash();
            this.role = user.getRole();
        }

        public Long getId() { return id; }
        public String getName() { return name; }
        public String getEmail() { return email; }
        public Role getRole() { return role; }

        @Override
        public Collection<? extends GrantedAuthority> getAuthorities() {
            return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
        }

        @Override
        public String getPassword() { return passwordHash; }

        @Override
        public String getUsername() { return email; }
    }
}
