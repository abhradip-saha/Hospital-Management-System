package com.Hospital.Management.System.medicinesales.controller;

import com.Hospital.Management.System.medicinesales.dto.CreateMedicineSaleRequest;
import com.Hospital.Management.System.medicinesales.dto.MedicineSaleResponse;
import com.Hospital.Management.System.medicinesales.dto.MedicineSaleSummaryResponse;
import com.Hospital.Management.System.medicinesales.dto.MedicineSalesDashboardResponse;
import com.Hospital.Management.System.medicinesales.service.MedicineSaleService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/medicine-sales")
public class MedicineSaleController {
    private final MedicineSaleService saleService;

    public MedicineSaleController(MedicineSaleService saleService) {
        this.saleService = saleService;
    }

    @PostMapping
    public ResponseEntity<MedicineSaleResponse> createSale(@Valid @RequestBody CreateMedicineSaleRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(saleService.createSale(request));
    }

    @GetMapping
    public Page<MedicineSaleSummaryResponse> getSales(
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return saleService.getSales(pageable);
    }

    @GetMapping("/dashboard")
    public MedicineSalesDashboardResponse getDashboard() {
        return saleService.getDashboard();
    }

    @GetMapping("/{id}")
    public MedicineSaleResponse getSale(@PathVariable UUID id) {
        return saleService.getSale(id);
    }
}
