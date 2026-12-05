package com.Hospital.Management.System.doclogin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.Hospital.Management.System.doclogin.entity.Medicine;
import java.util.UUID;

@Repository 
public interface MedicineRepository extends JpaRepository<Medicine, UUID> {
    boolean existsByDrugNameIgnoreCase(String drugName);

    boolean existsByDrugNameIgnoreCaseAndIdNot(String drugName, UUID id);
}
