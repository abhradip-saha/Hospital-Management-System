package com.Hospital.Management.System.medicinesales.service;

import com.Hospital.Management.System.doclogin.entity.Medicine;
import com.Hospital.Management.System.doclogin.repository.MedicineRepository;
import com.Hospital.Management.System.medicinesales.dto.CreateMedicineSaleRequest;
import com.Hospital.Management.System.medicinesales.dto.MedicineSaleItemResponse;
import com.Hospital.Management.System.medicinesales.dto.MedicineSaleResponse;
import com.Hospital.Management.System.medicinesales.dto.MedicineSaleSummaryResponse;
import com.Hospital.Management.System.medicinesales.dto.MedicineSalesDashboardResponse;
import com.Hospital.Management.System.medicinesales.entity.MedicineSale;
import com.Hospital.Management.System.medicinesales.entity.MedicineSaleItem;
import com.Hospital.Management.System.medicinesales.repository.MedicineSaleRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MedicineSaleService {
    private static final ZoneId BUSINESS_ZONE = ZoneId.of("Asia/Kolkata");
    private static final BigDecimal HUNDRED = new BigDecimal("100");

    private final MedicineRepository medicineRepository;
    private final MedicineSaleRepository saleRepository;

    public MedicineSaleService(MedicineRepository medicineRepository, MedicineSaleRepository saleRepository) {
        this.medicineRepository = medicineRepository;
        this.saleRepository = saleRepository;
    }

    @Transactional
    public MedicineSaleResponse createSale(CreateMedicineSaleRequest request) {
        if (request.items() == null || request.items().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A sale must contain at least one medicine.");
        }

        Map<UUID, Integer> quantities = new HashMap<>();
        for (CreateMedicineSaleRequest.SaleLineRequest item : request.items()) {
            if (item.medicineId() == null || item.quantity() == null || item.quantity() < 1) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each medicine must have a positive quantity.");
            }
            try {
                quantities.merge(item.medicineId(), item.quantity(), Math::addExact);
            } catch (ArithmeticException exception) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Medicine quantity is too large.");
            }
        }

        List<UUID> medicineIds = quantities.keySet().stream().sorted(Comparator.naturalOrder()).toList();
        List<Medicine> medicines = medicineRepository.findAllByIdForUpdate(medicineIds);
        if (medicines.size() != medicineIds.size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "One or more medicines could not be found.");
        }

        for (Medicine medicine : medicines) {
            int requestedQuantity = quantities.get(medicine.getId());
            if (medicine.getStock() < requestedQuantity) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        medicine.getDrugName() + " has only " + medicine.getStock() + " units in stock.");
            }
        }

        MedicineSale sale = new MedicineSale();
        sale.setCreatedAt(Instant.now());
        String customerName = request.customerName() == null ? null : request.customerName().trim();
        sale.setCustomerName(customerName == null || customerName.isEmpty() ? null : customerName);

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal taxTotal = BigDecimal.ZERO;
        for (Medicine medicine : medicines) {
            int quantity = quantities.get(medicine.getId());
            BigDecimal lineSubtotal = medicine.getPrice()
                    .multiply(BigDecimal.valueOf(quantity))
                    .setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineTax = lineSubtotal
                    .multiply(medicine.getGstRate())
                    .divide(HUNDRED, 2, RoundingMode.HALF_UP);

            MedicineSaleItem item = new MedicineSaleItem();
            item.setMedicineId(medicine.getId());
            item.setMedicineName(medicine.getDrugName());
            item.setUnitPrice(medicine.getPrice());
            item.setQuantity(quantity);
            item.setGstRate(medicine.getGstRate());
            item.setLineSubtotal(lineSubtotal);
            item.setLineTax(lineTax);
            sale.addItem(item);

            medicine.setStock(medicine.getStock() - quantity);
            subtotal = subtotal.add(lineSubtotal);
            taxTotal = taxTotal.add(lineTax);
        }

        sale.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        sale.setTaxTotal(taxTotal.setScale(2, RoundingMode.HALF_UP));
        sale.setTotal(sale.getSubtotal().add(sale.getTaxTotal()).setScale(2, RoundingMode.HALF_UP));
        return toResponse(saleRepository.save(sale));
    }

    @Transactional(readOnly = true)
    public Page<MedicineSaleSummaryResponse> getSales(Pageable pageable) {
        return saleRepository.findAllByOrderByCreatedAtDesc(pageable).map(this::toSummary);
    }

    @Transactional(readOnly = true)
    public MedicineSaleResponse getSale(UUID id) {
        return saleRepository.findById(id)
                .map(this::toResponse)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Sale not found."));
    }

    @Transactional(readOnly = true)
    public MedicineSalesDashboardResponse getDashboard() {
        List<Medicine> medicines = medicineRepository.findAll();
        long stockUnitCount = medicines.stream()
                .map(Medicine::getStock)
                .filter(stock -> stock != null)
                .mapToLong(Integer::longValue)
                .sum();
        long outOfStockCount = medicines.stream()
                .filter(medicine -> medicine.getStock() != null && medicine.getStock() == 0)
                .count();

        LocalDate today = LocalDate.now(BUSINESS_ZONE);
        Instant startOfDay = today.atStartOfDay(BUSINESS_ZONE).toInstant();
        Instant startOfTomorrow = today.plusDays(1).atStartOfDay(BUSINESS_ZONE).toInstant();
        List<MedicineSale> todaySales =
                saleRepository.findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(startOfDay, startOfTomorrow);
        BigDecimal todaySalesTotal = todaySales.stream()
                .map(MedicineSale::getTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal todayTaxTotal = todaySales.stream()
                .map(MedicineSale::getTaxTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        List<MedicineSaleSummaryResponse> recentSales = saleRepository.findTop5ByOrderByCreatedAtDesc()
                .stream()
                .map(this::toSummary)
                .toList();

        return new MedicineSalesDashboardResponse(
                medicines.size(),
                stockUnitCount,
                outOfStockCount,
                todaySales.size(),
                todaySalesTotal.setScale(2, RoundingMode.HALF_UP),
                todayTaxTotal.setScale(2, RoundingMode.HALF_UP),
                recentSales);
    }

    private MedicineSaleResponse toResponse(MedicineSale sale) {
        List<MedicineSaleItemResponse> items = new ArrayList<>();
        for (MedicineSaleItem item : sale.getItems()) {
            items.add(new MedicineSaleItemResponse(
                    item.getMedicineId(),
                    item.getMedicineName(),
                    item.getUnitPrice(),
                    item.getQuantity(),
                    item.getGstRate(),
                    item.getLineSubtotal(),
                    item.getLineTax()));
        }
        return new MedicineSaleResponse(
                sale.getId(),
                sale.getCreatedAt(),
                sale.getCustomerName(),
                sale.getSubtotal(),
                sale.getTaxTotal(),
                sale.getTotal(),
                List.copyOf(items));
    }

    private MedicineSaleSummaryResponse toSummary(MedicineSale sale) {
        return new MedicineSaleSummaryResponse(
                sale.getId(),
                sale.getCreatedAt(),
                sale.getCustomerName(),
                sale.getSubtotal(),
                sale.getTaxTotal(),
                sale.getTotal(),
                sale.getItems().size());
    }
}
