package com.Hospital.Management.System.repository;

import com.Hospital.Management.System.entity.Doctor;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DoctorRepository extends JpaRepository<Doctor, UUID> {
    @EntityGraph(attributePaths = "userAccount")
    List<Doctor> findAllByOrderByLastNameAscFirstNameAsc();

    @Override
    @EntityGraph(attributePaths = "userAccount")
    Optional<Doctor> findById(UUID id);
}
