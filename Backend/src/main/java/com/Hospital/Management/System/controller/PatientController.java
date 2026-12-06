package com.Hospital.Management.System.controller;

import java.util.List;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import jakarta.validation.Valid;
import tools.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import com.Hospital.Management.System.security.UserRole;
import com.Hospital.Management.System.validation.PatchSupport;
import org.springframework.transaction.annotation.Transactional;

@CrossOrigin(origins = "${app.cors.allowed-origin}")
@RestController 
@RequestMapping("/api/patients")
public class PatientController {
    private final PatientRepository patientRepository;
    private final UserAccountRepository userAccountRepository;
    private final AppointmentsRepository appointmentRepository;
    private final PatchSupport patchSupport;

    public PatientController(
            PatientRepository patientRepository,
            UserAccountRepository userAccountRepository,
            AppointmentsRepository appointmentRepository,
            PatchSupport patchSupport) {
        this.patientRepository = patientRepository;
        this.userAccountRepository = userAccountRepository;
        this.appointmentRepository = appointmentRepository;
        this.patchSupport = patchSupport;
    }

    @PostMapping("/insert")
    public Patient createPatient(@Valid @RequestBody Patient patient) {
        patient.setId(null);
        return patientRepository.save(patient);
    }

    @GetMapping
    public List<Patient> getAllPatient()
    {
        return patientRepository.findAll();
    }

    @GetMapping("/me")
    public ResponseEntity<Patient> getMyProfile(@AuthenticationPrincipal Jwt jwt) {
        return patientRepository.findByUsername(jwt.getSubject())
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/me")
    public ResponseEntity<Patient> updateMyProfile(
            @RequestBody JsonNode patch,
            @AuthenticationPrincipal Jwt jwt) {
        return patientRepository.findByUsername(jwt.getSubject())
                .map(patient -> {
                    patchSupport.merge(patch, patient, Set.of(
                            "name", "age", "blood", "email", "phoneNumber"));
                    return ResponseEntity.ok(patientRepository.save(patient));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Patient> getPatientById(@PathVariable UUID id) {
        return patientRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PatchMapping("/update/{id}")
    public ResponseEntity<Patient> updatePatient(
            @PathVariable UUID id,
            @RequestBody JsonNode patch) {
        return patientRepository.findById(id)
                .map(patient -> {
                    patchSupport.merge(patch, patient, Set.of(
                            "id", "name", "age", "blood", "email", "phoneNumber", "username"));
                    return ResponseEntity.ok(patientRepository.save(patient));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/delete/{id}")
    @Transactional
    public ResponseEntity<Map<String, Boolean>> deletePatient(@PathVariable UUID id) {
        return patientRepository.findById(id)
                .map(patient -> {
                    appointmentRepository.deleteAllByPatientUsername(patient.getUsername());
                    patientRepository.delete(patient);
                    userAccountRepository.findByUsername(patient.getUsername())
                            .filter(account -> account.getRole() == UserRole.PATIENT)
                            .ifPresent(userAccountRepository::delete);
                    Map<String, Boolean> response = new HashMap<>();
                    response.put("deleted", true);
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
