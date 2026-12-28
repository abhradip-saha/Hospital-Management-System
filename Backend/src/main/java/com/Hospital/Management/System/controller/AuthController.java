package com.Hospital.Management.System.controller;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.repository.UserAccountRepository;
import com.Hospital.Management.System.security.JwtTokenService;
import com.Hospital.Management.System.security.PatientAccountService;
import com.Hospital.Management.System.security.PasswordResetOtpService;
import com.Hospital.Management.System.security.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import com.Hospital.Management.System.validation.ValidPhoneNumber;
import java.util.Locale;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final UserAccountRepository userAccountRepository;
    private final JwtTokenService jwtTokenService;
    private final PatientAccountService patientAccountService;
    private final PasswordResetOtpService passwordResetOtpService;

    public AuthController(
            AuthenticationManager authenticationManager,
            UserAccountRepository userAccountRepository,
            JwtTokenService jwtTokenService,
            PatientAccountService patientAccountService,
            PasswordResetOtpService passwordResetOtpService) {
        this.authenticationManager = authenticationManager;
        this.userAccountRepository = userAccountRepository;
        this.jwtTokenService = jwtTokenService;
        this.patientAccountService = patientAccountService;
        this.passwordResetOtpService = passwordResetOtpService;
    }

    @PostMapping("/login")
    public ResponseEntity<JwtTokenService.LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        String username = request.username().trim().toLowerCase(Locale.ROOT);
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(username, request.password()));
        UserAccount account = userAccountRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new IllegalStateException("Authenticated account could not be loaded."));
        return ResponseEntity.ok(jwtTokenService.createToken(account));
    }

    @PostMapping("/patient-signup")
    public ResponseEntity<Patient> registerPatient(@Valid @RequestBody PatientSignupRequest request) {
        Patient patient = patientAccountService.register(
                request.name(),
                request.email(),
                request.phoneNumber(),
                request.age(),
                request.blood(),
                request.username(),
                request.password());
        return ResponseEntity.status(201).body(patient);
    }

    @PostMapping("/forgot-password/request-otp")
    public ResponseEntity<java.util.Map<String, String>> requestPasswordResetOtp(
            @Valid @RequestBody PasswordResetOtpRequest request) {
        UserRole role = parseRole(request.role());
        passwordResetOtpService.requestOtp(request.usernameOrEmail(), role);
        String channelMessage = role == UserRole.PATIENT || role == UserRole.DOCTOR
                ? "If this is a valid account, an OTP would have been sent to the registered email and phone. Check your messages and spam folder."
                : "If this is a valid account, an OTP would have been sent to the registered email. Check your spam folder.";
        return ResponseEntity.ok(java.util.Map.of("message", channelMessage));
    }

    @PostMapping("/forgot-password/verify-otp")
    public ResponseEntity<java.util.Map<String, String>> verifyPasswordResetOtp(
            @Valid @RequestBody VerifyPasswordResetOtpRequest request) {
        UserRole role = parseRole(request.role());
        passwordResetOtpService.verifyOtpAndReset(
                request.usernameOrEmail(),
                request.otp(),
                request.newPassword(),
                role);
        return ResponseEntity.ok(java.util.Map.of("message", "Password reset successfully."));
    }

    private UserRole parseRole(String roleName) {
        try {
            return UserRole.valueOf(roleName.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Invalid account role.");
        }
    }

    public record LoginRequest(
            @NotBlank(message = "Username or email is required.")
            @Size(max = 254, message = "Username or email must be 254 characters or fewer.")
            String username,
            @NotBlank(message = "Password is required.")
            String password) {
    }

    public record PatientSignupRequest(
            @NotBlank(message = "Name is required.")
            @Size(max = 255, message = "Name must be 255 characters or fewer.")
            String name,
            @NotBlank(message = "Email is required.")
            @Email(message = "Enter a valid email address.")
            @Size(max = 254, message = "Email must be 254 characters or fewer.")
            String email,
            @NotBlank(message = "Phone number is required.")
            @Size(max = 16, message = "Phone number must be in E.164 format.")
            @ValidPhoneNumber
            String phoneNumber,
            @NotNull(message = "Age is required.")
            @PositiveOrZero(message = "Age must be zero or more.")
            Integer age,
            @NotBlank(message = "Blood group is required.")
            @Pattern(regexp = "^(A|B|AB|O)[+-]$", message = "Select a valid blood group.")
            String blood,
            @NotBlank(message = "Username is required.")
            @Size(max = 64, message = "Username must be 64 characters or fewer.")
            @Pattern(regexp = "[a-zA-Z0-9._-]{3,64}", message = "Username format is invalid.")
            String username,
            @NotBlank(message = "Password is required.")
            @Size(min = 8, message = "Password must be at least 8 characters.")
            String password) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "Username or email is required.")
            @Size(max = 254, message = "Username or email must be 254 characters or fewer.")
            String usernameOrEmail,
            @NotBlank(message = "New password is required.")
            @Size(min = 8, message = "Password must be at least 8 characters.")
            String newPassword,
            @NotBlank(message = "Account role is required.")
            String role) {
    }

    public record PasswordResetOtpRequest(
            @NotBlank(message = "Username or email is required.")
            @Size(max = 254, message = "Username or email must be 254 characters or fewer.")
            String usernameOrEmail,
            @NotBlank(message = "Account role is required.")
            String role) {
    }

    public record VerifyPasswordResetOtpRequest(
            @NotBlank(message = "Username or email is required.")
            @Size(max = 254, message = "Username or email must be 254 characters or fewer.")
            String usernameOrEmail,
            @NotBlank(message = "OTP is required.")
            @Pattern(regexp = "\\d{6}", message = "OTP must be 6 digits.")
            String otp,
            @NotBlank(message = "New password is required.")
            @Size(min = 8, message = "Password must be at least 8 characters.")
            String newPassword,
            @NotBlank(message = "Account role is required.")
            String role) {
    }
}
