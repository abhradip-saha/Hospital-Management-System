package com.Hospital.Management.System.controller;

import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.security.DoctorAccountService;
import com.Hospital.Management.System.security.UserRole;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/doctors")
public class AdminDoctorController {
    private final DoctorAccountService doctorAccountService;

    public AdminDoctorController(DoctorAccountService doctorAccountService) {
        this.doctorAccountService = doctorAccountService;
    }

    @PostMapping
    public ResponseEntity<DoctorAccountResponse> createDoctor(@Valid @RequestBody CreateDoctorRequest request) {
        UserAccount doctor = doctorAccountService.createDoctor(request.username(), request.password());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new DoctorAccountResponse(doctor.getUsername(), doctor.getRole()));
    }

    public record CreateDoctorRequest(
            @NotBlank(message = "Username is required.")
            @Size(min = 3, max = 64, message = "Username must contain 3-64 characters.")
            @Pattern(regexp = "[a-zA-Z0-9._-]{3,64}", message = "Username may contain letters, digits, dots, underscores, and hyphens.")
            String username,
            @NotBlank(message = "Password is required.")
            @Size(min = 12, max = 72, message = "Password must contain 12-72 characters.")
            String password) {
    }

    public record DoctorAccountResponse(String username, UserRole role) {
    }
}
