package com.Hospital.Management.System.security;

import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordResetService {
    private final UserAccountRepository userAccountRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;

    public PasswordResetService(
            UserAccountRepository userAccountRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            PasswordEncoder passwordEncoder) {
        this.userAccountRepository = userAccountRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public void resetPassword(String identifier, String newPassword, UserRole role) {
        if (identifier == null || identifier.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username or email is required.");
        }
        if (newPassword == null || newPassword.length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at least 8 characters.");
        }
        if (newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds the supported length.");
        }
        if (role != UserRole.PATIENT
                && role != UserRole.DOCTOR
                && role != UserRole.ADMIN
                && role != UserRole.MEDICINE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid account role.");
        }

        String normalizedIdentifier = identifier.trim().toLowerCase(Locale.ROOT);
        UserAccount account = findAccount(normalizedIdentifier, role);
        account.updatePasswordHash(passwordEncoder.encode(newPassword));
        userAccountRepository.save(account);
    }

    private UserAccount findAccount(String identifier, UserRole role) {
        UserAccount usernameMatch = userAccountRepository.findByUsername(identifier).orElse(null);
        if (usernameMatch != null) {
            if (usernameMatch.getRole() == role) {
                return usernameMatch;
            }
            throw accountNotFound();
        }

        if (role == UserRole.PATIENT) {
            Patient match = null;
            for (Patient patient : patientRepository.findAllByEmailIgnoreCase(identifier)) {
                if (match != null) {
                    throw accountNotFound();
                }
                match = patient;
            }
            if (match != null) {
                return userAccountRepository.findByUsername(match.getUsername())
                        .filter(account -> account.getRole() == UserRole.PATIENT)
                        .orElseThrow(this::accountNotFound);
            }
        }

        if (role == UserRole.DOCTOR) {
            Doctor match = null;
            for (Doctor doctor : doctorRepository.findAllByEmailIgnoreCase(identifier)) {
                if (match != null) {
                    throw accountNotFound();
                }
                match = doctor;
            }
            if (match != null) {
                UserAccount account = match.getUserAccount();
                if (account.getRole() == UserRole.DOCTOR) {
                    return account;
                }
            }
        }

        throw accountNotFound();
    }

    private ResponseStatusException accountNotFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient or doctor account was not found.");
    }
}
