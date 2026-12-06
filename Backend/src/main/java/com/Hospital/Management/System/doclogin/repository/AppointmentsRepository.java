package com.Hospital.Management.System.doclogin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.EntityGraph;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.math.BigDecimal;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

@Repository 
public interface AppointmentsRepository extends JpaRepository<Appointment, UUID>{
    @Override
    @EntityGraph(attributePaths = { "doctor" })
    List<Appointment> findAll();

    @EntityGraph(attributePaths = { "doctor" })
    List<Appointment> findAllByDoctor_Id(UUID doctorId);

    @Override
    @EntityGraph(attributePaths = { "doctor" })
    Optional<Appointment> findById(UUID id);

    @EntityGraph(attributePaths = { "doctor" })
    Optional<Appointment> findByIdAndDoctor_Id(UUID id, UUID doctorId);

    List<Appointment> findAllByPatientUsername(String patientUsername);

    Optional<Appointment> findByIdAndPatientUsername(UUID id, String patientUsername);

    @Modifying
    @Query("delete from Appointment appointment where appointment.patientUsername = :patientUsername")
    int deleteAllByPatientUsername(@Param("patientUsername") String patientUsername);

    @Modifying
    @Query("update Appointment appointment set appointment.fees = :fees where appointment.doctor.id = :doctorId")
    int updateFeesForDoctor(@Param("doctorId") UUID doctorId, @Param("fees") BigDecimal fees);

    Appointment findFirstByAppointmentDateOrderByAppointmentTokenDesc(LocalDate appointmentDate);
}
