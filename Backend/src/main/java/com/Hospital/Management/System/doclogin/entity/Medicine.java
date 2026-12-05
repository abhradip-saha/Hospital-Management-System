package com.Hospital.Management.System.doclogin.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

@Entity 
@Table(name = "medicines")
public class Medicine {

    @Id 
    @GeneratedValue(strategy = jakarta.persistence.GenerationType.UUID)
    private UUID id;

    @NotBlank(message = "Medicine name is required.")
    @Size(max = 255, message = "Medicine name must be 255 characters or fewer.")
    @Column(name = "drug_name")
    private String drugName;

    @NotBlank(message = "Stock is required.")
    @Pattern(regexp = "\\d+", message = "Stock must be a non-negative whole number.")
    @Size(max = 255, message = "Stock must be 255 characters or fewer.")
    private String stock;

    public Medicine(UUID id, String drugName, String stock) {
        super();
        this.id = id;
        this.drugName = drugName;
        this.stock = stock;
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

    public String getStock() {
        return stock;
    }

    public void setStock(String stock) {
        this.stock = stock;
    }
}
