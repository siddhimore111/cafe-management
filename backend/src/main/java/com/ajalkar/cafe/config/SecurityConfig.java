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
            .headers(headers -> headers.frameOptions(frame -> frame.sameOrigin()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(authenticationEntryPoint)
                .accessDeniedHandler(accessDeniedHandler)
            )
            .authorizeHttpRequests(auth -> auth
                // Allow all OPTIONS preflight requests unconditionally
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Public authentication, dev console, and docs endpoints
<<<<<<< Updated upstream
                .requestMatchers("/api/auth/login", "/api/auth/register", "/api/auth/refresh", "/api/auth/logout", "/api/auth/login/**", "/api/auth/register/**", "/api/auth/forgot-password/**").permitAll()
                .requestMatchers("/api/superadmin/auth/login", "/api/superadmin/auth/refresh", "/api/superadmin/auth/forgot-password/**").permitAll()
                .requestMatchers("/api/payments/webhook", "/api/platform/maintenance-status", "/api/plans/cafe").permitAll()
=======
                .requestMatchers("/api/auth/login", "/api/auth/register", "/api/auth/login/**", "/api/auth/register/**", "/api/auth/forgot-password/**").permitAll()
>>>>>>> Stashed changes
                .requestMatchers("/auth/login", "/auth/register", "/auth/login/**", "/auth/register/**", "/auth/forgot-password/**").permitAll()
                .requestMatchers("/api/cafe/branches/status/**", "/api/owner/branches/status/**", "/api/v1/owner/branches/status/**").permitAll()
                .requestMatchers("/api/realtime/**").permitAll()
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/actuator/health", "/actuator/info").permitAll()
                .requestMatchers("/h2-console/**").permitAll()

<<<<<<< Updated upstream
                // Centralized Super Admin endpoints (strictly platform roles only)
                .requestMatchers("/api/superadmin/**")
                    .hasAnyAuthority("ROLE_SUPER_ADMIN", "SUPER_ADMIN", "ROLE_PLATFORM_ADMIN", "PLATFORM_ADMIN",
                                     "ROLE_PLATFORM_SUPPORT", "PLATFORM_SUPPORT", "ROLE_PLATFORM_FINANCE", "PLATFORM_FINANCE",
                                     "ROLE_PLATFORM_ANALYST", "PLATFORM_ANALYST")

=======
>>>>>>> Stashed changes
                // Explicit role authorizations - permit all valid cafe roles across management and analytics
                .requestMatchers("/api/owner/branches/**", "/api/v1/owner/branches/**", "/api/cafe/branches/**", "/api/branches/**",
                                 "/api/owner/branches", "/api/v1/owner/branches", "/api/cafe/branches", "/api/branches")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN",
                                     "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN", "ROLE_BRANCH_STAFF", "BRANCH_STAFF",
                                     "ROLE_MANAGER", "MANAGER", "ROLE_CASHIER", "CASHIER", "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")
                .requestMatchers("/api/owner/**", "/api/v1/owner/**")
<<<<<<< Updated upstream
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_BUSINESS_OWNER", "BUSINESS_OWNER",
                                     "ROLE_BUSINESS_ADMIN", "BUSINESS_ADMIN", "ROLE_CAFE_ADMIN", "CAFE_ADMIN",
=======
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN",
>>>>>>> Stashed changes
                                     "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN", "ROLE_BRANCH_STAFF", "BRANCH_STAFF",
                                     "ROLE_MANAGER", "MANAGER", "ROLE_CASHIER", "CASHIER", "ROLE_WAITER", "WAITER",
                                     "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/auth/users")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER",
                                     "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN",
                                     "ROLE_CASHIER", "CASHIER", "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")
                .requestMatchers("/api/cafe/reports/**")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER",
                                     "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN",
                                     "ROLE_CASHIER", "CASHIER", "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/cafe/settings")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_CAFE_ADMIN", "CAFE_ADMIN",
                                     "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN", "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")
                .requestMatchers("/api/cafe/purchase/**")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER",
                                     "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN",
                                     "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/cafe/**")
                    .hasAnyAuthority("ROLE_ADMIN", "ADMIN", "ROLE_OWNER", "OWNER", "ROLE_MANAGER", "MANAGER",
                                     "ROLE_CAFE_ADMIN", "CAFE_ADMIN", "ROLE_BRANCH_ADMIN", "BRANCH_ADMIN",
                                     "ROLE_USER", "USER", "ROLE_SUPER_ADMIN", "SUPER_ADMIN")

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

        configuration.setAllowedOriginPatterns(Arrays.asList(
                "http://localhost:*",
                "http://127.0.0.1:*",
                "*"
        ));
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
