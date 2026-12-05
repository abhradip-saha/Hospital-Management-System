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
    @EntityGraph(attributePaths = "doctor")
    List<Appointment> findAll();

    @Override
    @EntityGraph(attributePaths = "doctor")
    Optional<Appointment> findById(UUID id);

    Appointment findFirstByAppointmentDateOrderByAppointmentTokenDesc(LocalDate appointmentDate);
}
