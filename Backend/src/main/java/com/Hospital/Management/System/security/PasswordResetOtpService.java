package com.Hospital.Management.System.security;

import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PasswordResetOtpService {
    private static final Logger LOGGER = LoggerFactory.getLogger(PasswordResetOtpService.class);
    private final UserAccountRepository userAccountRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;
    private final OtpDeliveryService deliveryService;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, PendingOtp> pendingOtps = new ConcurrentHashMap<>();
    private final long expiryMinutes;

    public PasswordResetOtpService(
            UserAccountRepository userAccountRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository,
            PasswordEncoder passwordEncoder,
            OtpDeliveryService deliveryService,
            @Value("${app.password-reset.otp-expiry-minutes:10}") long expiryMinutes) {
        this.userAccountRepository = userAccountRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.passwordEncoder = passwordEncoder;
        this.deliveryService = deliveryService;
        this.expiryMinutes = expiryMinutes;
    }

    public void requestOtp(String identifier, UserRole role) {
        if (identifier == null || identifier.isBlank()
                || (role != UserRole.PATIENT
                && role != UserRole.DOCTOR
                && role != UserRole.ADMIN
                && role != UserRole.MEDICINE)) {
            return;
        }

        deliveryService.requireDeliveryConfigured(role);
        AccountChannels channels;
        try {
            channels = findChannels(identifier.trim().toLowerCase(Locale.ROOT), role);
        } catch (ResponseStatusException ignored) {
            return;
        }

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        try {
            deliveryService.sendEmail(channels.email(), otp);
            if (role == UserRole.PATIENT || role == UserRole.DOCTOR) {
                deliveryService.sendSms(channels.phone(), otp);
            }
            String key = otpKey(channels.account().getUsername(), role);
            pendingOtps.put(key, new PendingOtp(hash(otp), Instant.now().plusSeconds(expiryMinutes * 60)));
        } catch (RuntimeException exception) {
            LOGGER.error("Password-reset OTP delivery failed for role {}.", role, exception);
        }
    }

    @Transactional
    public void verifyOtpAndReset(
            String identifier,
            String otp,
            String newPassword,
            UserRole role) {
        if (identifier == null || identifier.isBlank() || otp == null || !otp.matches("\\d{6}")
                || newPassword == null || newPassword.length() < 8) {
            throw invalidOtp();
        }
        if (newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds the supported length.");
        }

        AccountChannels channels;
        try {
            channels = findChannels(identifier.trim().toLowerCase(Locale.ROOT), role);
        } catch (RuntimeException exception) {
            throw invalidOtp();
        }
        String key = otpKey(channels.account().getUsername(), role);
        PendingOtp pending = pendingOtps.get(key);
        if (pending == null || pending.expiresAt().isBefore(Instant.now())
                || !MessageDigest.isEqual(pending.hash(), hash(otp))) {
            pendingOtps.remove(key);
            throw invalidOtp();
        }

        channels.account().updatePasswordHash(passwordEncoder.encode(newPassword));
        userAccountRepository.save(channels.account());
        pendingOtps.remove(key);
    }

    private AccountChannels findChannels(String identifier, UserRole role) {
        UserAccount account = userAccountRepository.findByUsername(identifier).orElse(null);
        if (account == null) {
            if (role == UserRole.PATIENT) {
                for (Patient patient : patientRepository.findAllByEmailIgnoreCase(identifier)) {
                    account = userAccountRepository.findByUsername(patient.getUsername())
                            .filter(match -> match.getRole() == UserRole.PATIENT)
                            .orElse(null);
                    if (account != null) {
                        break;
                    }
                }
            } else if (role == UserRole.DOCTOR) {
                for (Doctor doctor : doctorRepository.findAllByEmailIgnoreCase(identifier)) {
                    if (doctor.getUserAccount().getRole() == UserRole.DOCTOR) {
                        account = doctor.getUserAccount();
                        break;
                    }
                }
            }
        }
        if (account == null || account.getRole() != role) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found.");
        }

        if (role == UserRole.PATIENT) {
            Patient patient = patientRepository.findByUsername(account.getUsername())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
            return new AccountChannels(account, patient.getEmail(), patient.getPhoneNumber());
        }
        if (role == UserRole.DOCTOR) {
            Doctor doctor = doctorRepository.findByUserAccountUsername(account.getUsername())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found."));
            return new AccountChannels(account, doctor.getEmail(), doctor.getPhoneNumber());
        }
        return new AccountChannels(account, account.getUsername().contains("@") ? account.getUsername() : null, null);
    }

    private String otpKey(String username, UserRole role) {
        return role.name() + ":" + username.trim().toLowerCase(Locale.ROOT);
    }

    private byte[] hash(String otp) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(otp.getBytes(StandardCharsets.UTF_8));
        } catch (Exception exception) {
            throw new IllegalStateException("Could not secure OTP.", exception);
        }
    }

    private ResponseStatusException invalidOtp() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or expired OTP.");
    }

    private record AccountChannels(UserAccount account, String email, String phone) {}
    private record PendingOtp(byte[] hash, Instant expiresAt) {}
}
