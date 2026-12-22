package com.Hospital.Management.System.security;

import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PatientAccountService {
    private static final Pattern USERNAME_PATTERN = Pattern.compile("[a-zA-Z0-9._-]{3,64}");

    private final UserAccountRepository userAccountRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;

    public PatientAccountService(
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
    public Patient register(
            String name,
            String email,
            String phoneNumber,
            Integer age,
            String blood,
            String username,
            String password) {
        String normalizedUsername = username.trim().toLowerCase(Locale.ROOT);
        if (!USERNAME_PATTERN.matcher(normalizedUsername).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username format is invalid.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds the supported length.");
        }
        if (userAccountRepository.existsByUsername(normalizedUsername)
                || patientRepository.existsByUsername(normalizedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is not unique.");
        }
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email is required.");
        }
        String normalizedEmail = email.trim();
        if (patientRepository.existsByEmailIgnoreCase(normalizedEmail)
                || doctorRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email is not unique.");
        }

        UserAccount account = new UserAccount(
                normalizedUsername,
                passwordEncoder.encode(password),
                UserRole.PATIENT);
        userAccountRepository.save(account);

        Patient patient = new Patient();
        patient.setName(name.trim());
        patient.setEmail(normalizedEmail);
        patient.setPhoneNumber(phoneNumber.trim());
        patient.setAge(age);
        patient.setBlood(blood);
        patient.setUsername(normalizedUsername);
        return patientRepository.save(patient);
    }
}
