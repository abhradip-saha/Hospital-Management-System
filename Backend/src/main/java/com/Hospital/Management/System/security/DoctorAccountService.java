package com.Hospital.Management.System.security;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DoctorAccountService {
    private static final Pattern USERNAME_PATTERN = Pattern.compile("[a-zA-Z0-9._-]{3,64}");

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;

    public DoctorAccountService(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserAccount createDoctor(String username, String password) {
        String normalizedUsername = username.trim().toLowerCase(Locale.ROOT);
        if (!USERNAME_PATTERN.matcher(normalizedUsername).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username format is invalid.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds the supported length.");
        }
        if (userAccountRepository.existsByUsername(normalizedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That username is already in use.");
        }

        UserAccount doctor = new UserAccount(
                normalizedUsername,
                passwordEncoder.encode(password),
                UserRole.DOCTOR);
        return userAccountRepository.save(doctor);
    }
}
