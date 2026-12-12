package com.Hospital.Management.System.medicinesales.repository;

import com.Hospital.Management.System.medicinesales.entity.MedicineSale;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MedicineSaleRepository extends JpaRepository<MedicineSale, UUID> {
    Page<MedicineSale> findAllByOrderByCreatedAtDesc(Pageable pageable);

    List<MedicineSale> findTop5ByOrderByCreatedAtDesc();

    List<MedicineSale> findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Instant startInclusive,
            Instant endExclusive);
}
