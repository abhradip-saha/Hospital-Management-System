package com.Hospital.Management.System.security;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.util.Base64;
import java.util.Collection;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.convert.converter.Converter;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfiguration {
    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {
        BearerTokenResolver defaultBearerTokenResolver = new DefaultBearerTokenResolver();
        BearerTokenResolver bearerTokenResolver = request -> {
            String requestUri = request.getRequestURI();
            boolean publicAuthRequest = "POST".equals(request.getMethod())
                    && (requestUri.endsWith("/api/auth/login")
                    || requestUri.endsWith("/api/auth/patient-signup")
                    || requestUri.endsWith("/api/auth/forgot-password/request-otp")
                    || requestUri.endsWith("/api/auth/forgot-password/verify-otp"));
            return publicAuthRequest ? null : defaultBearerTokenResolver.resolve(request);
        };

        return http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/login",
                                "/api/auth/patient-signup",
                                "/api/auth/forgot-password/request-otp",
                                "/api/auth/forgot-password/verify-otp")
                        .permitAll()
                        .requestMatchers("/api/admin/**").hasRole(UserRole.ADMIN.name())
                        .requestMatchers(HttpMethod.POST, "/api/appointments/book")
                        .hasRole(UserRole.PATIENT.name())
                        .requestMatchers(HttpMethod.POST, "/api/appointments/insert")
                        .hasRole(UserRole.ADMIN.name())
                        .requestMatchers(HttpMethod.PATCH, "/api/appointments/update/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.DOCTOR.name(), UserRole.PATIENT.name())
                        .requestMatchers(HttpMethod.DELETE, "/api/appointments/delete/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.PATIENT.name())
                        .requestMatchers("/api/doctors").hasAnyRole(
                                UserRole.ADMIN.name(), UserRole.DOCTOR.name(), UserRole.PATIENT.name())
                        .requestMatchers(HttpMethod.GET, "/api/doctors/me")
                        .hasRole(UserRole.DOCTOR.name())
                        .requestMatchers(HttpMethod.PATCH, "/api/doctors/me")
                        .hasRole(UserRole.DOCTOR.name())
                        .requestMatchers(HttpMethod.GET, "/api/patients/me")
                        .hasRole(UserRole.PATIENT.name())
                        .requestMatchers(HttpMethod.PATCH, "/api/patients/me")
                        .hasRole(UserRole.PATIENT.name())
                        .requestMatchers("/api/patients", "/api/patients/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.DOCTOR.name())
                        .requestMatchers(HttpMethod.GET, "/api/medicines", "/api/medicines/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.DOCTOR.name(), UserRole.MEDICINE.name())
                        .requestMatchers("/api/medicines", "/api/medicines/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.MEDICINE.name())
                        .requestMatchers("/api/medicine-sales", "/api/medicine-sales/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.MEDICINE.name())
                        .requestMatchers(HttpMethod.GET, "/api/appointments", "/api/appointments/**")
                        .hasAnyRole(UserRole.ADMIN.name(), UserRole.DOCTOR.name(), UserRole.PATIENT.name())
                        .anyRequest().denyAll())
                .oauth2ResourceServer(resourceServer -> resourceServer
                                .bearerTokenResolver(bearerTokenResolver)
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)))
                .build();
    }

    @Bean
    AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    SecretKey jwtSecretKey(@Value("${app.security.jwt-secret}") String encodedSecret) {
        final byte[] secret;
        try {
            secret = Base64.getDecoder().decode(encodedSecret);
        } catch (IllegalArgumentException exception) {
            throw new IllegalStateException("JWT_SECRET must be a valid Base64-encoded secret.", exception);
        }

        if (secret.length < 32) {
            throw new IllegalStateException("JWT_SECRET must decode to at least 32 bytes.");
        }

        return new SecretKeySpec(secret, "HmacSHA256");
    }

    @Bean
    JwtEncoder jwtEncoder(SecretKey jwtSecretKey) {
        return new NimbusJwtEncoder(new ImmutableSecret<>(jwtSecretKey));
    }

    @Bean
    JwtDecoder jwtDecoder(SecretKey jwtSecretKey) {
        return NimbusJwtDecoder.withSecretKey(jwtSecretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
    }

    @Bean
    JwtAuthenticationConverter jwtAuthenticationConverter() {
        Converter<Jwt, Collection<GrantedAuthority>> authoritiesConverter = jwt -> {
            List<String> roles = jwt.getClaimAsStringList("roles");
            if (roles == null) {
                return List.of();
            }
            return roles.stream()
                    .<GrantedAuthority>map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                    .toList();
        };

        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(authoritiesConverter);
        return converter;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origin}") String allowedOrigin) {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(allowedOrigin));
        configuration.setAllowedMethods(List.of("GET", "POST", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
