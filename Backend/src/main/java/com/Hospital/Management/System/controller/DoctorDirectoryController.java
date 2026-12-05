package com.Hospital.Management.System.controller;

import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.repository.DoctorRepository;
import java.util.List;
import java.util.UUID;
import java.math.BigDecimal;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@CrossOrigin(origins = "${app.cors.allowed-origin}")
@RestController
@RequestMapping("/api/doctors")
public class DoctorDirectoryController {
    private final DoctorRepository doctorRepository;

    public DoctorDirectoryController(DoctorRepository doctorRepository) {
        this.doctorRepository = doctorRepository;
    }

    @GetMapping
    public List<DoctorDirectoryEntry> getDoctors() {
        return doctorRepository.findAllByOrderByLastNameAscFirstNameAsc().stream()
                .map(DoctorDirectoryController::toDirectoryEntry)
                .toList();
    }

    private static DoctorDirectoryEntry toDirectoryEntry(Doctor doctor) {
        return new DoctorDirectoryEntry(
                doctor.getId(),
                doctor.getFirstName(),
                doctor.getLastName(),
                doctor.getSpecialization(),
                doctor.getDoctorFee());
    }

    public record DoctorDirectoryEntry(
            UUID id,
            String firstName,
            String lastName,
            String specialization,
            BigDecimal doctorFee) {
    }
}
