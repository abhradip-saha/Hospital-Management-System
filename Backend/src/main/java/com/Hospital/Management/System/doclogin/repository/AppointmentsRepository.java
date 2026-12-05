package com.Hospital.Management.System.doclogin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.EntityGraph;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository 
public interface AppointmentsRepository extends JpaRepository<Appointment, UUID>{
    @Override
    @EntityGraph(attributePaths = { "doctor", "patient" })
    List<Appointment> findAll();

    @EntityGraph(attributePaths = { "doctor", "patient" })
    List<Appointment> findAllByDoctor_Id(UUID doctorId);

    @Override
    @EntityGraph(attributePaths = { "doctor", "patient" })
    Optional<Appointment> findById(UUID id);

    @EntityGraph(attributePaths = { "doctor", "patient" })
    Optional<Appointment> findByIdAndDoctor_Id(UUID id, UUID doctorId);

    boolean existsByPatient_Id(UUID patientId);

    Appointment findFirstByAppointmentDateOrderByAppointmentTokenDesc(LocalDate appointmentDate);
}
