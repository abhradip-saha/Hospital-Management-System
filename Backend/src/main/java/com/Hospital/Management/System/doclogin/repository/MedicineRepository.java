package com.Hospital.Management.System.doclogin.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.Hospital.Management.System.doclogin.entity.Medicine;
import java.util.UUID;
import java.util.Collection;
import java.util.List;
import jakarta.persistence.LockModeType;

@Repository 
public interface MedicineRepository extends JpaRepository<Medicine, UUID> {
    boolean existsByDrugNameIgnoreCase(String drugName);

    boolean existsByDrugNameIgnoreCaseAndIdNot(String drugName, UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select medicine from Medicine medicine where medicine.id in :ids order by medicine.id")
    List<Medicine> findAllByIdForUpdate(@Param("ids") Collection<UUID> ids);
}
