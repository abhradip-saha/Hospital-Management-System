package com.Hospital.Management.System.repository;

import com.Hospital.Management.System.entity.Doctor;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface DoctorRepository extends JpaRepository<Doctor, UUID> {
    @EntityGraph(attributePaths = "userAccount")
    List<Doctor> findAllByOrderByLastNameAscFirstNameAsc();

    @Override
    @EntityGraph(attributePaths = "userAccount")
    Optional<Doctor> findById(UUID id);

    @EntityGraph(attributePaths = "userAccount")
    Optional<Doctor> findByUserAccountUsername(String username);

    @EntityGraph(attributePaths = "userAccount")
    List<Doctor> findAllByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select doctor from Doctor doctor")
    List<Doctor> lockAllForAppointmentTokenAllocation();
}
