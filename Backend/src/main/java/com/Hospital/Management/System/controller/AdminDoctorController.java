package com.Hospital.Management.System.controller;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.security.DoctorAccountService;
import com.Hospital.Management.System.validation.ValidPhoneNumber;
import com.Hospital.Management.System.validation.PatchSupport;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/doctors")
public class AdminDoctorController {
    private final DoctorAccountService doctorAccountService;
    private final PatchSupport patchSupport;

    public AdminDoctorController(DoctorAccountService doctorAccountService, PatchSupport patchSupport) {
        this.doctorAccountService = doctorAccountService;
        this.patchSupport = patchSupport;
    }

    @PostMapping
    public ResponseEntity<DoctorResponse> createDoctor(@Valid @RequestBody CreateDoctorRequest request) {
        Doctor doctor = doctorAccountService.createDoctor(
                request.firstName(),
                request.lastName(),
                request.age(),
                request.specialization(),
                request.email(),
                request.phoneNumber(),
                request.doctorFee(),
                request.username(),
                request.password());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(doctor));
    }

    @GetMapping
    public List<DoctorResponse> getDoctors() {
        return doctorAccountService.getDoctors().stream()
                .map(AdminDoctorController::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public DoctorResponse getDoctor(@PathVariable UUID id) {
        return toResponse(doctorAccountService.getDoctor(id));
    }

    @PatchMapping("/{id}")
    public DoctorResponse updateDoctor(
            @PathVariable UUID id,
            @RequestBody JsonNode patch) {
        Doctor currentDoctor = doctorAccountService.getDoctor(id);
        UpdateDoctorRequest current = new UpdateDoctorRequest(
                currentDoctor.getFirstName(),
                currentDoctor.getLastName(),
                currentDoctor.getAge(),
                currentDoctor.getSpecialization(),
                currentDoctor.getEmail(),
                currentDoctor.getPhoneNumber(),
                currentDoctor.getDoctorFee(),
                currentDoctor.getUserAccount().getUsername());
        UpdateDoctorRequest request = patchSupport.merge(
                patch,
                current,
                UpdateDoctorRequest.class,
                java.util.Set.of(
                        "firstName", "lastName", "age", "specialization",
                        "email", "phoneNumber", "doctorFee", "username"));
        Doctor doctor = doctorAccountService.updateDoctor(
                id,
                request.firstName(),
                request.lastName(),
                request.age(),
                request.specialization(),
                request.email(),
                request.phoneNumber(),
                request.doctorFee(),
                request.username());
        return toResponse(doctor);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDoctor(@PathVariable UUID id) {
        doctorAccountService.deleteDoctor(id);
        return ResponseEntity.noContent().build();
    }

    private static DoctorResponse toResponse(Doctor doctor) {
        UserAccount account = doctor.getUserAccount();
        return new DoctorResponse(
                doctor.getId(),
                doctor.getFirstName(),
                doctor.getLastName(),
                doctor.getAge(),
                doctor.getSpecialization(),
                doctor.getEmail(),
                doctor.getPhoneNumber(),
                doctor.getDoctorFee(),
                account.getUsername());
    }

    public record CreateDoctorRequest(
            @NotBlank(message = "First name is required.")
            @Size(max = 80, message = "First name must be 80 characters or fewer.")
            String firstName,
            @NotBlank(message = "Last name is required.")
            @Size(max = 80, message = "Last name must be 80 characters or fewer.")
            String lastName,
            @NotNull(message = "Age is required.")
            @Min(value = 1, message = "Age must be at least 1.")
            @Max(value = 120, message = "Age must be 120 or less.")
            Integer age,
            @NotBlank(message = "Specialization is required.")
            @Size(max = 120, message = "Specialization must be 120 characters or fewer.")
            String specialization,
            @NotBlank(message = "Email is required.")
            @Email(message = "Enter a valid email address.")
            @Size(max = 254, message = "Email must be 254 characters or fewer.")
            String email,
            @NotBlank(message = "Phone number is required.")
            @Size(max = 16, message = "Phone number must be in E.164 format.")
            @ValidPhoneNumber
            String phoneNumber,
            @NotNull(message = "Doctor fee is required.")
            @jakarta.validation.constraints.Positive(message = "Doctor fee must be greater than zero.")
            @jakarta.validation.constraints.Digits(
                    integer = 10, fraction = 2,
                    message = "Doctor fee must have no more than two decimal places.")
            BigDecimal doctorFee,
            @NotBlank(message = "Username is required.")
            @Size(min = 3, max = 64, message = "Username must contain 3-64 characters.")
            @Pattern(regexp = "[a-zA-Z0-9._-]{3,64}", message = "Username may contain letters, digits, dots, underscores, and hyphens.")
            String username,
            @NotBlank(message = "Password is required.")
            @Size(min = 8, max = 72, message = "Password must contain 8-72 characters.")
            String password) {
    }

    public record UpdateDoctorRequest(
            @NotBlank(message = "First name is required.")
            @Size(max = 80, message = "First name must be 80 characters or fewer.")
            String firstName,
            @NotBlank(message = "Last name is required.")
            @Size(max = 80, message = "Last name must be 80 characters or fewer.")
            String lastName,
            @NotNull(message = "Age is required.")
            @Min(value = 1, message = "Age must be at least 1.")
            @Max(value = 120, message = "Age must be 120 or less.")
            Integer age,
            @NotBlank(message = "Specialization is required.")
            @Size(max = 120, message = "Specialization must be 120 characters or fewer.")
            String specialization,
            @NotBlank(message = "Email is required.")
            @Email(message = "Enter a valid email address.")
            @Size(max = 254, message = "Email must be 254 characters or fewer.")
            String email,
            @NotBlank(message = "Phone number is required.")
            @Size(max = 16, message = "Phone number must be in E.164 format.")
            @ValidPhoneNumber
            String phoneNumber,
            @NotNull(message = "Doctor fee is required.")
            @jakarta.validation.constraints.Positive(message = "Doctor fee must be greater than zero.")
            @jakarta.validation.constraints.Digits(
                    integer = 10, fraction = 2,
                    message = "Doctor fee must have no more than two decimal places.")
            BigDecimal doctorFee,
            @NotBlank(message = "Username is required.")
            @Size(min = 3, max = 64, message = "Username must contain 3-64 characters.")
            @Pattern(regexp = "[a-zA-Z0-9._-]{3,64}", message = "Username may contain letters, digits, dots, underscores, and hyphens.")
            String username) {
    }

    public record DoctorResponse(
            UUID id,
            String firstName,
            String lastName,
            Integer age,
            String specialization,
            String email,
            String phoneNumber,
            BigDecimal doctorFee,
            String username) {
    }
}
