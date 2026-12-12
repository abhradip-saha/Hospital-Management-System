package com.Hospital.Management.System.medicinesales.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record MedicineSaleItemResponse(
        UUID medicineId,
        String medicineName,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal gstRate,
        BigDecimal lineSubtotal,
        BigDecimal lineTax) {
}
