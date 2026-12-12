package com.Hospital.Management.System.medicinesales.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public record CreateMedicineSaleRequest(
        @Size(max = 255, message = "Customer name must be 255 characters or fewer.")
        String customerName,
        @NotEmpty(message = "A sale must contain at least one medicine.")
        @Size(max = 50, message = "A sale cannot contain more than 50 medicine types.")
        List<@Valid SaleLineRequest> items) {

    public record SaleLineRequest(
            @NotNull(message = "Medicine ID is required.")
            UUID medicineId,
            @NotNull(message = "Quantity is required.")
            @Positive(message = "Quantity must be greater than zero.")
            Integer quantity) {
    }
}
