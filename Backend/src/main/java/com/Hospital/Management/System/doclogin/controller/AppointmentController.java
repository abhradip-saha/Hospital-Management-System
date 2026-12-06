package com.Hospital.Management.System.doclogin.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.time.LocalDate;

import jakarta.validation.Valid;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import tools.jackson.databind.JsonNode;
import com.Hospital.Management.System.validation.ValidPhoneNumber;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.doclogin.service.AppointmentSchedulingService;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.repository.DoctorRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.server.ResponseStatusException;

@CrossOrigin(origins = "${app.cors.allowed-origin}")
@RestController 
@RequestMapping("/api/appointments") 
public class AppointmentController {

    private final AppointmentsRepository appointmentRepository;
    private final AppointmentSchedulingService appointmentSchedulingService;
    private final DoctorRepository doctorRepository;

    public AppointmentController(
            AppointmentsRepository appointmentRepository,
            AppointmentSchedulingService appointmentSchedulingService,
            DoctorRepository doctorRepository) {
        this.appointmentRepository = appointmentRepository;
        this.appointmentSchedulingService = appointmentSchedulingService;
        this.doctorRepository = doctorRepository;
    }

    @PostMapping("/book")
    public Appointment bookAppointment(
            @Valid @RequestBody PatientBookingRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return appointmentSchedulingService.createForPatient(
                request.doctorId(),
                request.name(),
                request.age(),
                request.blood(),
                request.phoneNumber(),
                request.symptoms(),
                request.urgency(),
                request.appointmentDate(),
                jwt.getSubject());
    }

    @PostMapping("/insert")
    public Appointment createAppointment(@Valid @RequestBody Appointment appointment) {
        return appointmentSchedulingService.create(appointment);
    }

    @GetMapping
    public List<Appointment> getAllAppointments(@AuthenticationPrincipal Jwt jwt) {
        if (isAdmin(jwt)) {
            return appointmentRepository.findAll();
        }

        if (isPatient(jwt)) {
            return appointmentRepository.findAllByPatientUsername(jwt.getSubject());
        }

        return appointmentRepository.findAllByDoctor_Id(getDoctor(jwt).getId());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getAppointmentById(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt) {
        return (isAdmin(jwt)
                ? appointmentRepository.findById(id)
                : isPatient(jwt)
                        ? appointmentRepository.findByIdAndPatientUsername(id, jwt.getSubject())
                        : appointmentRepository.findByIdAndDoctor_Id(id, getDoctor(jwt).getId()))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/update/{id}")
    public ResponseEntity<Appointment> updateAppointment(
            @PathVariable UUID id,
            @RequestBody JsonNode patch,
            @AuthenticationPrincipal Jwt jwt) {
        return (isAdmin(jwt)
                ? appointmentSchedulingService.updateByAdmin(id, patch)
                : isPatient(jwt)
                        ? appointmentSchedulingService.updateByPatient(id, patch, jwt.getSubject())
                        : appointmentSchedulingService.updateByDoctor(
                                id, patch, getDoctor(jwt).getId()))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Map<String, Boolean>> deleteAppointment(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt) {
        return (isAdmin(jwt)
                ? appointmentRepository.findById(id)
                : appointmentRepository.findByIdAndPatientUsername(id, jwt.getSubject()))
                .map(appointment -> {
                    appointmentRepository.delete(appointment);
                    Map<String, Boolean> response = new HashMap<>();
                    response.put("Deleted", Boolean.TRUE);
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    private boolean isAdmin(Jwt jwt) {
        List<String> roles = jwt.getClaimAsStringList("roles");
        return roles != null && roles.contains("ADMIN");
    }

    private boolean isPatient(Jwt jwt) {
        List<String> roles = jwt.getClaimAsStringList("roles");
        return roles != null && roles.contains("PATIENT");
    }

    private Doctor getDoctor(Jwt jwt) {
        return doctorRepository.findByUserAccountUsername(jwt.getSubject())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "No doctor profile is linked to this account."));
    }

    public record PatientBookingRequest(
            @NotNull(message = "A doctor is required.")
            UUID doctorId,
            @NotBlank(message = "Patient name is required.")
            @Size(max = 255, message = "Patient name must be 255 characters or fewer.")
            String name,
            @NotNull(message = "Age is required.")
            @PositiveOrZero(message = "Age must be zero or more.")
            Integer age,
            @NotBlank(message = "Blood group is required.")
            @Pattern(regexp = "^(A|B|AB|O)[+-]$", message = "Select a valid blood group.")
            String blood,
            @NotBlank(message = "Phone number is required.")
            @Size(max = 16, message = "Phone number must be in E.164 format.")
            @ValidPhoneNumber
            String phoneNumber,
            @NotBlank(message = "Symptoms are required.")
            @Size(max = 255, message = "Symptoms must be 255 characters or fewer.")
            String symptoms,
            @NotBlank(message = "Urgency is required.")
            @Pattern(regexp = "(?i)^(low|medium|high)$", message = "Urgency must be low, medium, or high.")
            String urgency,
            @NotNull(message = "Appointment date is required.")
            @FutureOrPresent(message = "Appointment date must be today or in the future.")
            LocalDate appointmentDate) {
    }
}
