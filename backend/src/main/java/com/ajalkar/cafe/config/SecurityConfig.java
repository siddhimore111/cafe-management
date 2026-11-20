package com.ajalkar.cafe.config;

import com.ajalkar.cafe.security.CustomAccessDeniedHandler;
import com.ajalkar.cafe.security.JwtAuthenticationEntryPoint;
import com.ajalkar.cafe.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
@RequiredArgsConstructor
public class SecurityConfig {

    private final AppProperties appProperties;
    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final JwtAuthenticationEntryPoint authenticationEntryPoint;
    private final CustomAccessDeniedHandler accessDeniedHandler;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(authenticationEntryPoint)
                .accessDeniedHandler(accessDeniedHandler)
            )
            .authorizeHttpRequests(auth -> auth
                // Allow all OPTIONS preflight requests unconditionally
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Public authentication and docs endpoints
                .requestMatchers("/api/auth/login", "/api/auth/register", "/api/auth/login/**", "/api/auth/register/**").permitAll()
                .requestMatchers("/auth/login", "/auth/register", "/auth/login/**", "/auth/register/**").permitAll()
                .requestMatchers("/api/cafe/branches/status/**", "/api/owner/branches/status/**", "/api/v1/owner/branches/status/**").permitAll()
                .requestMatchers("/api/realtime/**").permitAll()
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/actuator/health", "/actuator/info").permitAll()

                // Explicit role authorizations
                .requestMatchers(HttpMethod.GET, "/api/owner/branches", "/api/v1/owner/branches", "/api/cafe/branches").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN")
                .requestMatchers("/api/cafe/branches/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN")
                .requestMatchers("/api/owner/**", "/api/v1/owner/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_MANAGER", "MANAGER")
                .requestMatchers(HttpMethod.GET, "/api/auth/users").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN", "ROLE_CASHIER", "CASHIER")
                .requestMatchers("/api/cafe/reports/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN", "ROLE_CASHIER", "CASHIER")
                .requestMatchers(HttpMethod.PUT, "/api/cafe/settings").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN")
                .requestMatchers("/api/cafe/purchase/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/cafe/**").hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN")

                // All other /api/** endpoints require authentication
                .requestMatchers("/api/**").authenticated()
                .anyRequest().permitAll()
            )
            .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> allowedOrigins = new ArrayList<>(Arrays.asList(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://localhost:3000",
                "http://127.0.0.1:3000"
        ));

        if (appProperties.getFrontendUrl() != null && !appProperties.getFrontendUrl().isBlank()) {
            String customUrl = appProperties.getFrontendUrl().trim();
            if (!allowedOrigins.contains(customUrl)) {
                allowedOrigins.add(customUrl);
            }
        }

        configuration.setAllowedOriginPatterns(Arrays.asList(
                "http://localhost:*",
                "http://127.0.0.1:*",
                "*"
        ));
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setExposedHeaders(Arrays.asList("Authorization", "Content-Disposition"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
