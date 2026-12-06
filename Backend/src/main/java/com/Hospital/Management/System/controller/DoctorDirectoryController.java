package com.Hospital.Management.System.controller;

import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.security.DoctorAccountService;
import com.Hospital.Management.System.validation.PatchSupport;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.math.BigDecimal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import com.Hospital.Management.System.validation.ValidPhoneNumber;

@CrossOrigin(origins = "${app.cors.allowed-origin}")
@RestController
@RequestMapping("/api/doctors")
public class DoctorDirectoryController {
    private final DoctorRepository doctorRepository;
    private final DoctorAccountService doctorAccountService;
    private final PatchSupport patchSupport;

    public DoctorDirectoryController(
            DoctorRepository doctorRepository,
            DoctorAccountService doctorAccountService,
            PatchSupport patchSupport) {
        this.doctorRepository = doctorRepository;
        this.doctorAccountService = doctorAccountService;
        this.patchSupport = patchSupport;
    }

    @GetMapping
    public List<DoctorDirectoryEntry> getDoctors() {
        return doctorRepository.findAllByOrderByLastNameAscFirstNameAsc().stream()
                .map(DoctorDirectoryController::toDirectoryEntry)
                .toList();
    }

    @GetMapping("/me")
    public ResponseEntity<DoctorProfileResponse> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        return doctorRepository.findByUserAccountUsername(jwt.getSubject())
                .map(DoctorDirectoryController::toProfileResponse)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PatchMapping("/me")
    public ResponseEntity<DoctorProfileResponse> updateMyProfile(
            @RequestBody JsonNode patch,
            @AuthenticationPrincipal Jwt jwt) {
        return doctorRepository.findByUserAccountUsername(jwt.getSubject())
                .map(doctor -> {
                    DoctorProfileUpdateRequest current = toProfileUpdateRequest(doctor);
                    DoctorProfileUpdateRequest request = patchSupport.merge(
                            patch,
                            current,
                            DoctorProfileUpdateRequest.class,
                            Set.of(
                                    "firstName", "lastName", "age", "specialization",
                                    "email", "phoneNumber", "doctorFee"));
                    Doctor updatedDoctor = doctorAccountService.updateDoctor(
                            doctor.getId(),
                            request.firstName().trim(),
                            request.lastName().trim(),
                            request.age(),
                            request.specialization().trim(),
                            request.email().trim(),
                            request.phoneNumber().trim(),
                            request.doctorFee(),
                            doctor.getUserAccount().getUsername());
                    return ResponseEntity.ok(toProfileResponse(updatedDoctor));
                })
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    private static DoctorDirectoryEntry toDirectoryEntry(Doctor doctor) {
        return new DoctorDirectoryEntry(
                doctor.getId(),
                doctor.getFirstName(),
                doctor.getLastName(),
                doctor.getSpecialization(),
                doctor.getDoctorFee());
    }

    private static DoctorProfileResponse toProfileResponse(Doctor doctor) {
        return new DoctorProfileResponse(
                doctor.getId(),
                doctor.getFirstName(),
                doctor.getLastName(),
                doctor.getAge(),
                doctor.getSpecialization(),
                doctor.getEmail(),
                doctor.getPhoneNumber(),
                doctor.getDoctorFee(),
                doctor.getUserAccount().getUsername());
    }

    private static DoctorProfileUpdateRequest toProfileUpdateRequest(Doctor doctor) {
        return new DoctorProfileUpdateRequest(
                doctor.getFirstName(),
                doctor.getLastName(),
                doctor.getAge(),
                doctor.getSpecialization(),
                doctor.getEmail(),
                doctor.getPhoneNumber(),
                doctor.getDoctorFee());
    }

    public record DoctorDirectoryEntry(
            UUID id,
            String firstName,
            String lastName,
            String specialization,
            BigDecimal doctorFee) {
    }

    public record DoctorProfileResponse(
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

    public record DoctorProfileUpdateRequest(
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
            @Positive(message = "Doctor fee must be greater than zero.")
            @Digits(integer = 10, fraction = 2, message = "Doctor fee must have no more than two decimal places.")
            BigDecimal doctorFee) {
    }
}
