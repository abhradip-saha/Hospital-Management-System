package com.Hospital.Management.System.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.Hospital.Management.System.entity.Patient;
import java.util.UUID;

@Repository 
public interface PatientRepository extends JpaRepository<Patient, UUID> {

}
