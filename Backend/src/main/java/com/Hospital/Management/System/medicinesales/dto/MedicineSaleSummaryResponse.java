package com.Hospital.Management.System.medicinesales.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record MedicineSaleSummaryResponse(
        UUID id,
        Instant createdAt,
        String customerName,
        BigDecimal subtotal,
        BigDecimal taxTotal,
        BigDecimal total,
        Integer itemCount) {
}
