package com.Hospital.Management.System;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import com.Hospital.Management.System.security.BootstrapAdminRunner;
import com.Hospital.Management.System.security.BootstrapMedicineRunner;
import com.Hospital.Management.System.security.DoctorAccountService;
import com.Hospital.Management.System.security.JwtTokenService;
import com.Hospital.Management.System.security.PasswordResetService;
import com.Hospital.Management.System.security.OtpDeliveryService;
import com.Hospital.Management.System.security.UserRole;
import com.Hospital.Management.System.repository.PatientRepository;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.time.Instant;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.junit.jupiter.api.Test;
import org.springframework.boot.ApplicationArguments;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.web.server.ResponseStatusException;

class AuthSecurityTests {
    @Test
    void requiresEmailForAllOtpRequestsAndSmsForPatientAndDoctor() {
        OtpDeliveryService emailOnly = new OtpDeliveryService(
                Optional.of(mock(JavaMailSender.class)),
                "smtp.example.com",
                "no-reply@example.com",
                "",
                "",
                "");

        emailOnly.requireDeliveryConfigured(UserRole.ADMIN);
        emailOnly.requireDeliveryConfigured(UserRole.MEDICINE);
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> emailOnly.requireDeliveryConfigured(UserRole.PATIENT));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, exception.getStatusCode());

        OtpDeliveryService noEmail = new OtpDeliveryService(
                Optional.empty(),
                "",
                "no-reply@example.com",
                "sid",
                "token",
                "+15551234567");
        ResponseStatusException emailException = assertThrows(
                ResponseStatusException.class,
                () -> noEmail.requireDeliveryConfigured(UserRole.MEDICINE));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, emailException.getStatusCode());
    }

    @Test
    void resetsPatientAndDoctorPasswordsAsHashes() {
        UserAccountRepository userAccountRepository = mock(UserAccountRepository.class);
        PatientRepository patientRepository = mock(PatientRepository.class);
        DoctorRepository doctorRepository = mock(DoctorRepository.class);
        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        UserAccount patient = new UserAccount("patient1", passwordEncoder.encode("old-password"), UserRole.PATIENT);
        UserAccount doctor = new UserAccount("doctor1", passwordEncoder.encode("old-password"), UserRole.DOCTOR);
        UserAccount admin = new UserAccount("admin", passwordEncoder.encode("old-password"), UserRole.ADMIN);
        UserAccount medicine = new UserAccount("medicine", passwordEncoder.encode("old-password"), UserRole.MEDICINE);
        when(userAccountRepository.findByUsername("patient1")).thenReturn(Optional.of(patient));
        when(userAccountRepository.findByUsername("doctor1")).thenReturn(Optional.of(doctor));
        when(userAccountRepository.findByUsername("admin")).thenReturn(Optional.of(admin));
        when(userAccountRepository.findByUsername("medicine")).thenReturn(Optional.of(medicine));

        PasswordResetService service = new PasswordResetService(
                userAccountRepository,
                patientRepository,
                doctorRepository,
                passwordEncoder);
        service.resetPassword("patient1", "patient-new-password", UserRole.PATIENT);
        service.resetPassword("doctor1", "doctor-new-password", UserRole.DOCTOR);
        service.resetPassword("admin", "admin-new-password", UserRole.ADMIN);
        service.resetPassword("medicine", "medicine-new-password", UserRole.MEDICINE);

        assertTrue(passwordEncoder.matches("patient-new-password", patient.getPasswordHash()));
        assertTrue(passwordEncoder.matches("doctor-new-password", doctor.getPasswordHash()));
        assertTrue(passwordEncoder.matches("admin-new-password", admin.getPasswordHash()));
        assertTrue(passwordEncoder.matches("medicine-new-password", medicine.getPasswordHash()));
        verify(userAccountRepository).save(patient);
        verify(userAccountRepository).save(doctor);
    }
    @Test
    void updatesExistingBootstrapUsernamesAndPasswords() throws Exception {
        UserAccountRepository repository = mock(UserAccountRepository.class);
        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        UserAccount admin = new UserAccount("admin", passwordEncoder.encode("old-admin-password"), UserRole.ADMIN);
        UserAccount medicine = new UserAccount("medicine", passwordEncoder.encode("old-medicine-password"), UserRole.MEDICINE);
        when(repository.findAllByRole(UserRole.ADMIN)).thenReturn(List.of(admin));
        when(repository.findAllByRole(UserRole.MEDICINE)).thenReturn(List.of(medicine));
        when(repository.existsByUsername("admin@hospital.com")).thenReturn(false);
        when(repository.existsByUsername("medicine@hospital.com")).thenReturn(false);
        ApplicationArguments arguments = mock(ApplicationArguments.class);

        new BootstrapAdminRunner(
                repository,
                passwordEncoder,
                "admin@hospital.com",
                "admin_password")
                .run(arguments);
        new BootstrapMedicineRunner(
                repository,
                passwordEncoder,
                "medicine@hospital.com",
                "medicine_password")
                .run(arguments);

        assertEquals("admin@hospital.com", admin.getUsername());
        assertTrue(passwordEncoder.matches("admin_password", admin.getPasswordHash()));
        assertEquals("medicine@hospital.com", medicine.getUsername());
        assertTrue(passwordEncoder.matches("medicine_password", medicine.getPasswordHash()));
        verify(repository).save(admin);
        verify(repository).save(medicine);
    }

    @Test
    void updatesConfiguredBootstrapPasswordsWhenUsernamesAlreadyMatch() throws Exception {
        UserAccountRepository repository = mock(UserAccountRepository.class);
        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        UserAccount admin = new UserAccount(
                "admin@hospital.com",
                passwordEncoder.encode("old-admin-password"),
                UserRole.ADMIN);
        UserAccount medicine = new UserAccount(
                "medicine@hospital.com",
                passwordEncoder.encode("old-medicine-password"),
                UserRole.MEDICINE);
        when(repository.findAllByRole(UserRole.ADMIN)).thenReturn(List.of(admin));
        when(repository.findAllByRole(UserRole.MEDICINE)).thenReturn(List.of(medicine));
        ApplicationArguments arguments = mock(ApplicationArguments.class);

        new BootstrapAdminRunner(repository, passwordEncoder, "admin@hospital.com", "admin_password")
                .run(arguments);
        new BootstrapMedicineRunner(repository, passwordEncoder, "medicine@hospital.com", "medicine_password")
                .run(arguments);

        assertTrue(passwordEncoder.matches("admin_password", admin.getPasswordHash()));
        assertTrue(passwordEncoder.matches("medicine_password", medicine.getPasswordHash()));
        verify(repository).save(admin);
        verify(repository).save(medicine);
    }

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
        DoctorRepository doctorRepository = mock(DoctorRepository.class);
        AppointmentsRepository appointmentsRepository = mock(AppointmentsRepository.class);
        BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
        when(repository.existsByUsername("doctor1")).thenReturn(false);
        when(repository.save(any(UserAccount.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(doctorRepository.save(any(Doctor.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Doctor doctor = new DoctorAccountService(repository, doctorRepository, passwordEncoder, appointmentsRepository)
                .createDoctor(
                        " Ada ",
                        " Lovelace ",
                        36,
                        " Cardiology ",
                        " ada@example.com ",
                        "+14155552671",
                        new BigDecimal("125.00"),
                        "Doctor1",
                        "correct-horse-battery");
        UserAccount account = doctor.getUserAccount();
        String secondHash = passwordEncoder.encode("correct-horse-battery");

        assertEquals("doctor1", account.getUsername());
        assertEquals(UserRole.DOCTOR, account.getRole());
        assertEquals("Ada", doctor.getFirstName());
        assertEquals("Lovelace", doctor.getLastName());
        assertEquals("Cardiology", doctor.getSpecialization());
        assertEquals("ada@example.com", doctor.getEmail());
        assertEquals("+14155552671", doctor.getPhoneNumber());
        assertEquals(new BigDecimal("125.00"), doctor.getDoctorFee());
        assertNotEquals("correct-horse-battery", account.getPasswordHash());
        assertNotEquals(account.getPasswordHash(), secondHash);
        assertTrue(passwordEncoder.matches("correct-horse-battery", account.getPasswordHash()));
        assertTrue(passwordEncoder.matches("correct-horse-battery", secondHash));
        verify(repository).save(any(UserAccount.class));
        verify(doctorRepository).save(doctor);
    }

    @Test
    void reportsDuplicateDoctorUsernameAsConflict() {
        UserAccountRepository userAccountRepository = mock(UserAccountRepository.class);
        DoctorRepository doctorRepository = mock(DoctorRepository.class);
        AppointmentsRepository appointmentsRepository = mock(AppointmentsRepository.class);
        when(userAccountRepository.existsByUsername("doctor1")).thenReturn(true);

        DoctorAccountService service = new DoctorAccountService(
                userAccountRepository,
                doctorRepository,
                new BCryptPasswordEncoder(),
                appointmentsRepository);
        ResponseStatusException exception = org.junit.jupiter.api.Assertions.assertThrows(
                ResponseStatusException.class,
                () -> service.createDoctor(
                        "Ada",
                        "Lovelace",
                        36,
                        "Cardiology",
                        "ada@example.com",
                        "+14155552671",
                        BigDecimal.ZERO,
                        "Doctor1",
                        "correct-horse-battery"));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(userAccountRepository, never()).save(any(UserAccount.class));
        verify(doctorRepository, never()).save(any(Doctor.class));
    }

    @Test
    void updatesDoctorProfileAndLoginUsernameWithoutChangingPassword() {
        UserAccountRepository userAccountRepository = mock(UserAccountRepository.class);
        DoctorRepository doctorRepository = mock(DoctorRepository.class);
        AppointmentsRepository appointmentsRepository = mock(AppointmentsRepository.class);
        UserAccount account = new UserAccount("doctor1", "encoded-password", UserRole.DOCTOR);
        Doctor doctor = new Doctor(
                "Ada",
                "Lovelace",
                36,
                "Cardiology",
                "ada@example.com",
                "+14155552671",
                account);
        UUID doctorId = UUID.randomUUID();
        when(doctorRepository.findById(doctorId)).thenReturn(Optional.of(doctor));
        when(userAccountRepository.existsByUsernameAndIdNot("doctor2", null)).thenReturn(false);
        when(doctorRepository.save(doctor)).thenReturn(doctor);

        Doctor updated = new DoctorAccountService(
                userAccountRepository,
                doctorRepository,
                new BCryptPasswordEncoder(),
                appointmentsRepository)
                .updateDoctor(
                        doctorId,
                        " Ada ",
                        " Lovelace ",
                        37,
                        " Neurology ",
                        " ada@example.com ",
                        "+14155552671",
                        new BigDecimal("150.00"),
                        "Doctor2");

        assertEquals("Ada", updated.getFirstName());
        assertEquals("Lovelace", updated.getLastName());
        assertEquals(37, updated.getAge());
        assertEquals("Neurology", updated.getSpecialization());
        assertEquals(new BigDecimal("150.00"), updated.getDoctorFee());
        assertEquals("doctor2", updated.getUserAccount().getUsername());
        assertEquals("encoded-password", updated.getUserAccount().getPasswordHash());
        verify(doctorRepository).save(doctor);
        verify(appointmentsRepository).updateFeesForDoctor(doctorId, new BigDecimal("150.00"));
    }

    @Test
    void deletesDoctorProfileById() {
        UserAccountRepository userAccountRepository = mock(UserAccountRepository.class);
        DoctorRepository doctorRepository = mock(DoctorRepository.class);
        AppointmentsRepository appointmentsRepository = mock(AppointmentsRepository.class);
        Doctor doctor = new Doctor(
                "Ada",
                "Lovelace",
                36,
                "Cardiology",
                "ada@example.com",
                "+14155552671",
                new UserAccount("doctor1", "encoded-password", UserRole.DOCTOR));
        UUID doctorId = UUID.randomUUID();
        when(doctorRepository.findById(doctorId)).thenReturn(Optional.of(doctor));

        new DoctorAccountService(
                userAccountRepository,
                doctorRepository,
                new BCryptPasswordEncoder(),
                appointmentsRepository)
                .deleteDoctor(doctorId);

        verify(doctorRepository).delete(doctor);
    }

    @Test
    void reportsDuplicateUsernameWhenUpdatingDoctorAsConflict() {
        UserAccountRepository userAccountRepository = mock(UserAccountRepository.class);
        DoctorRepository doctorRepository = mock(DoctorRepository.class);
        AppointmentsRepository appointmentsRepository = mock(AppointmentsRepository.class);
        Doctor doctor = new Doctor(
                "Ada",
                "Lovelace",
                36,
                "Cardiology",
                "ada@example.com",
                "+14155552671",
                new UserAccount("doctor1", "encoded-password", UserRole.DOCTOR));
        UUID doctorId = UUID.randomUUID();
        when(doctorRepository.findById(doctorId)).thenReturn(Optional.of(doctor));
        when(userAccountRepository.existsByUsernameAndIdNot("doctor2", null)).thenReturn(true);
        DoctorAccountService service = new DoctorAccountService(
                userAccountRepository,
                doctorRepository,
                new BCryptPasswordEncoder(),
                appointmentsRepository);

        ResponseStatusException exception = org.junit.jupiter.api.Assertions.assertThrows(
                ResponseStatusException.class,
                () -> service.updateDoctor(
                        doctorId,
                        "Ada",
                        "Lovelace",
                        36,
                        "Cardiology",
                        "ada@example.com",
                        "+14155552671",
                        BigDecimal.ZERO,
                        "Doctor2"));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(doctorRepository, never()).save(any(Doctor.class));
    }
}
