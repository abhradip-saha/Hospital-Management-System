package com.Hospital.Management.System.medicinesales.dto;

import java.math.BigDecimal;
import java.util.List;

public record MedicineSalesDashboardResponse(
        long medicineCount,
        long stockUnitCount,
        long outOfStockCount,
        long todaySaleCount,
        BigDecimal todaySalesTotal,
        BigDecimal todayTaxTotal,
        List<MedicineSaleSummaryResponse> recentSales) {
}
