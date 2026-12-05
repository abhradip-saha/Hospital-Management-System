package com.Hospital.Management.System.security;

import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.math.BigDecimal;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DoctorAccountService {
    private static final Pattern USERNAME_PATTERN = Pattern.compile("[a-zA-Z0-9._-]{3,64}");

    private final UserAccountRepository userAccountRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppointmentsRepository appointmentsRepository;

    public DoctorAccountService(
            UserAccountRepository userAccountRepository,
            DoctorRepository doctorRepository,
            PasswordEncoder passwordEncoder,
            AppointmentsRepository appointmentsRepository) {
        this.userAccountRepository = userAccountRepository;
        this.doctorRepository = doctorRepository;
        this.passwordEncoder = passwordEncoder;
        this.appointmentsRepository = appointmentsRepository;
    }

    @Transactional
    public Doctor createDoctor(
            String firstName,
            String lastName,
            Integer age,
            String specialization,
            String email,
            String phoneNumber,
            BigDecimal doctorFee,
            String username,
            String password) {
        String normalizedUsername = normalizeUsername(username);
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds the supported length.");
        }
        if (userAccountRepository.existsByUsername(normalizedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is not unique.");
        }

        UserAccount account = new UserAccount(
                normalizedUsername,
                passwordEncoder.encode(password),
                UserRole.DOCTOR);
        UserAccount savedAccount = userAccountRepository.save(account);
        Doctor doctor = new Doctor(
                firstName.trim(),
                lastName.trim(),
                age,
                specialization.trim(),
                email.trim(),
                phoneNumber.trim(),
                doctorFee,
                savedAccount);
        return doctorRepository.save(doctor);
    }

    @Transactional(readOnly = true)
    public Doctor getDoctor(UUID id) {
        return findDoctor(id);
    }

    @Transactional
    public Doctor updateDoctor(
            UUID id,
            String firstName,
            String lastName,
            Integer age,
            String specialization,
            String email,
            String phoneNumber,
            BigDecimal doctorFee,
            String username) {
        Doctor doctor = findDoctor(id);
        String normalizedUsername = normalizeUsername(username);
        if (userAccountRepository.existsByUsernameAndIdNot(
                normalizedUsername,
                doctor.getUserAccount().getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is not unique.");
        }

        doctor.getUserAccount().updateUsername(normalizedUsername);
        doctor.updateProfile(
                firstName.trim(),
                lastName.trim(),
                age,
                specialization.trim(),
                email.trim(),
                phoneNumber.trim(),
                doctorFee);
        Doctor savedDoctor = doctorRepository.save(doctor);
        appointmentsRepository.updateFeesForDoctor(id, doctorFee);
        return savedDoctor;
    }

    @Transactional
    public void deleteDoctor(UUID id) {
        doctorRepository.delete(findDoctor(id));
    }

    @Transactional(readOnly = true)
    public List<Doctor> getDoctors() {
        return doctorRepository.findAllByOrderByLastNameAscFirstNameAsc();
    }

    private Doctor findDoctor(UUID id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found."));
    }

    private String normalizeUsername(String username) {
        String normalizedUsername = username.trim().toLowerCase(Locale.ROOT);
        if (!USERNAME_PATTERN.matcher(normalizedUsername).matches()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Username format is invalid.");
        }
        return normalizedUsername;
    }
}
