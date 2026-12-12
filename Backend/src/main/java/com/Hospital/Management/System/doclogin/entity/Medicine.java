package com.Hospital.Management.System.doclogin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.DecimalMax;
import java.math.BigDecimal;
import java.util.UUID;

@Entity 
@Table(name = "medicines")
public class Medicine {

    @Id 
    @GeneratedValue(strategy = jakarta.persistence.GenerationType.UUID)
    private UUID id;

    @NotBlank(message = "Medicine name is required.")
    @Size(max = 255, message = "Medicine name must be 255 characters or fewer.")
    @Column(name = "drug_name", nullable = false, unique = true)
    private String drugName;

    @NotNull(message = "Stock is required.")
    @PositiveOrZero(message = "Stock must be zero or more.")
    private Integer stock;

    @NotNull(message = "Price is required.")
    @PositiveOrZero(message = "Price must be zero or more.")
    @Digits(integer = 10, fraction = 2, message = "Price must have no more than two decimal places.")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @NotNull(message = "GST rate is required.")
    @PositiveOrZero(message = "GST rate must be zero or more.")
    @DecimalMax(value = "100.00", message = "GST rate must be 100 percent or less.")
    @Digits(integer = 3, fraction = 2, message = "GST rate must have no more than two decimal places.")
    @Column(name = "gst_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal gstRate = BigDecimal.ZERO;

    public Medicine(UUID id, String drugName, Integer stock) {
        this(id, drugName, stock, BigDecimal.ZERO);
    }

    public Medicine(UUID id, String drugName, Integer stock, BigDecimal price) {
        super();
        this.id = id;
        this.drugName = drugName;
        this.stock = stock;
        this.price = price;
        this.gstRate = BigDecimal.ZERO;
    }

    public Medicine() {
        super();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getDrugName() {
        return drugName;
    }

    public void setDrugName(String drugName) {
        this.drugName = drugName;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public BigDecimal getGstRate() {
        return gstRate;
    }

    public void setGstRate(BigDecimal gstRate) {
        this.gstRate = gstRate;
    }
}
