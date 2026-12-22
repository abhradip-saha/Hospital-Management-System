package com.Hospital.Management.System.security;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class BootstrapMedicineRunner implements ApplicationRunner {
    private static final Pattern USERNAME_PATTERN = Pattern.compile("[a-zA-Z0-9._@-]{3,64}");

    private final UserAccountRepository userAccountRepository;
    private final PasswordEncoder passwordEncoder;
    private final String username;
    private final String password;

    public BootstrapMedicineRunner(
            UserAccountRepository userAccountRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.security.bootstrap-medicine-username:medicine@hospital.com}") String username,
            @Value("${app.security.bootstrap-medicine-password:}") String password) {
        this.userAccountRepository = userAccountRepository;
        this.passwordEncoder = passwordEncoder;
        this.username = username;
        this.password = password;
    }

    @Override
    public void run(ApplicationArguments args) {
        String normalizedUsername = username.trim().toLowerCase(Locale.ROOT);
        if (!USERNAME_PATTERN.matcher(normalizedUsername).matches()) {
            throw new IllegalStateException(
                    "Configure BOOTSTRAP_MEDICINE_USERNAME with 3-64 letters, digits, dots, underscores, hyphens, or at signs.");
        }

        List<UserAccount> existingMedicineAccounts = userAccountRepository.findAllByRole(UserRole.MEDICINE);
        if (existingMedicineAccounts.size() > 1) {
            throw new IllegalStateException(
                    "Multiple medicine accounts exist; cannot update the bootstrap medicine username.");
        }
        if (!existingMedicineAccounts.isEmpty()) {
            UserAccount medicineAccount = existingMedicineAccounts.get(0);
            boolean usernameChanged = !medicineAccount.getUsername().equals(normalizedUsername);
            boolean passwordConfigured = !password.isBlank();
            if (passwordConfigured && (password.length() < 8
                    || password.getBytes(StandardCharsets.UTF_8).length > 72)) {
                throw new IllegalStateException(
                        "Configure BOOTSTRAP_MEDICINE_PASSWORD with at least 8 characters and no more than 72 UTF-8 bytes.");
            }
            boolean passwordChanged = passwordConfigured
                    && !passwordEncoder.matches(password, medicineAccount.getPasswordHash());
            if (usernameChanged || passwordChanged) {
                if (usernameChanged && userAccountRepository.existsByUsername(normalizedUsername)) {
                    throw new IllegalStateException(
                            "The bootstrap medicine username is already assigned to another profile.");
                }
                if (usernameChanged) {
                    medicineAccount.updateUsername(normalizedUsername);
                }
                if (passwordChanged) {
                    medicineAccount.updatePasswordHash(passwordEncoder.encode(password));
                }
                userAccountRepository.save(medicineAccount);
            }
            return;
        }

        var existingAccount = userAccountRepository.findByUsername(normalizedUsername);
        if (existingAccount.isPresent()) {
            if (existingAccount.get().getRole() != UserRole.MEDICINE) {
                throw new IllegalStateException(
                        "The bootstrap medicine username is already assigned to another profile.");
            }
            return;
        }

        if (password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalStateException(
                    "Configure BOOTSTRAP_MEDICINE_PASSWORD with at least 8 characters and no more than 72 UTF-8 bytes.");
        }

        userAccountRepository.save(new UserAccount(
                normalizedUsername,
                passwordEncoder.encode(password),
                UserRole.MEDICINE));
    }
}
