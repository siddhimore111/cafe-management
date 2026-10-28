package com.ajalkar.cafe.security;

import com.ajalkar.cafe.entity.CafeUser;
import com.ajalkar.cafe.repository.CafeUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class CafeUserDetailsServiceImpl implements UserDetailsService {

    private final CafeUserRepository userRepository;

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String trimmed = identifier.trim();
        CafeUser user = userRepository.findByUsernameOrEmail(trimmed, trimmed)
                .or(() -> userRepository.findByUsername(trimmed))
                .orElseThrow(() -> new UsernameNotFoundException("User not found with identifier: " + identifier));

        return CafeUserPrincipal.create(user);
    }
}
