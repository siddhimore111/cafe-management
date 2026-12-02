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
        if (identifier == null || identifier.isBlank()) {
            throw new UsernameNotFoundException("Identifier cannot be empty");
        }
        String rawIdentifier = identifier.trim();
        String cleanPhone = rawIdentifier.replaceAll("[^0-9]", "");
        if (cleanPhone.startsWith("91") && cleanPhone.length() == 12) {
            cleanPhone = cleanPhone.substring(2);
        }
        final String phoneCandidate = cleanPhone.length() == 10 ? cleanPhone : null;

        CafeUser user = userRepository.findByIdentifier(rawIdentifier)
                .or(() -> phoneCandidate != null ? userRepository.findByPhone(phoneCandidate) : java.util.Optional.empty())
                .or(() -> userRepository.findByUsernameIgnoreCase(rawIdentifier))
                .or(() -> userRepository.findByEmailIgnoreCase(rawIdentifier))
                .or(() -> userRepository.findByUsernameOrEmail(rawIdentifier, rawIdentifier))
                .orElseThrow(() -> new UsernameNotFoundException("User not found with identifier: " + identifier));

        return CafeUserPrincipal.create(user);
    }
}
