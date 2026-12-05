package com.Hospital.Management.System;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.UserAccountRepository;
import com.Hospital.Management.System.security.DoctorAccountService;
import com.Hospital.Management.System.security.JwtTokenService;
import com.Hospital.Management.System.security.UserRole;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Instant;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

class AuthSecurityTests {
    @Test
    void createsAndValidatesRoleBearingAccessTokens() {
        SecretKey key = new SecretKeySpec(new byte[32], "HmacSHA256");
        JwtTokenService tokenService = new JwtTokenService(new NimbusJwtEncoder(new ImmutableSecret<>(key)));

        JwtTokenService.LoginResponse response = tokenService.createToken(
                new UserAccount("doctor", "hashed-password", UserRole.DOCTOR));
        JwtDecoder decoder = NimbusJwtDecoder.withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        var claims = decoder.decode(response.accessToken());

        assertEquals("doctor", claims.getSubject());
        assertEquals("DOCTOR", claims.getClaimAsStringList("roles").get(0));
        assertTrue(claims.getExpiresAt().isAfter(Instant.now()));
    }

    @Test
    void storesDoctorPasswordsAsHashesAndAssignsDoctorRole() {
        UserAccountRepository repository = mock(UserAccountRepository.class);
        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        when(repository.existsByUsername("doctor1")).thenReturn(false);
        when(repository.save(any(UserAccount.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserAccount account = new DoctorAccountService(repository, passwordEncoder)
                .createDoctor("Doctor1", "correct-horse-battery");
        String secondHash = passwordEncoder.encode("correct-horse-battery");

        assertEquals("doctor1", account.getUsername());
        assertEquals(UserRole.DOCTOR, account.getRole());
        assertNotEquals("correct-horse-battery", account.getPasswordHash());
        assertNotEquals(account.getPasswordHash(), secondHash);
        assertTrue(passwordEncoder.matches("correct-horse-battery", account.getPasswordHash()));
        assertTrue(passwordEncoder.matches("correct-horse-battery", secondHash));
        verify(repository).save(account);
    }
}
