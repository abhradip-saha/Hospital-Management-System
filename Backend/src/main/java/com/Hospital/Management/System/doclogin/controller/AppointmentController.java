package com.Hospital.Management.System.doclogin.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.validation.Valid;
import com.fasterxml.jackson.databind.JsonNode;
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

    @PostMapping("/insert")
    public Appointment createAppointment(@Valid @RequestBody Appointment appointment) {
        return appointmentSchedulingService.create(appointment);
    }

    @GetMapping
    public List<Appointment> getAllAppointments(@AuthenticationPrincipal Jwt jwt) {
        if (isAdmin(jwt)) {
            return appointmentRepository.findAll();
        }

        return appointmentRepository.findAllByDoctor_Id(getDoctor(jwt).getId());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Appointment> getAppointmentById(
            @PathVariable UUID id,
            @AuthenticationPrincipal Jwt jwt) {
        return (isAdmin(jwt)
                ? appointmentRepository.findById(id)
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
                : appointmentSchedulingService.updateByDoctor(
                        id, patch, getDoctor(jwt).getId()))
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Map<String,Boolean>> deleteAppointment(@PathVariable UUID id) {
        return appointmentRepository.findById(id)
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

    private Doctor getDoctor(Jwt jwt) {
        return doctorRepository.findByUserAccountUsername(jwt.getSubject())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "No doctor profile is linked to this account."));
    }
}
