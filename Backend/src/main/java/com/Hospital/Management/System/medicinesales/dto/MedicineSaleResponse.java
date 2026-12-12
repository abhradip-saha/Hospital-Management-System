package com.Hospital.Management.System.medicinesales.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record MedicineSaleResponse(
        UUID id,
        Instant createdAt,
        String customerName,
        BigDecimal subtotal,
        BigDecimal taxTotal,
        BigDecimal total,
        List<MedicineSaleItemResponse> items) {
}
