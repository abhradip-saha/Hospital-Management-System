package com.Hospital.Management.System.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Digits;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "patients")
public class Patient {
    @Id
    @GeneratedValue(strategy = jakarta.persistence.GenerationType.UUID)
    private UUID id;

    @NotBlank(message = "Name is required.")
    @Size(max = 255, message = "Name must be 255 characters or fewer.")
    @Column(name = "first_name")
    private String name;

    @NotNull(message = "Age is required.")
    @PositiveOrZero(message = "Age must be zero or more.")
    @Column(name = "age")
    private Integer age;

    @NotBlank(message = "Blood group is required.")
    @Pattern(regexp = "^(A|B|AB|O)[+-]$", message = "Select a valid blood group.")
    @Column(name = "blood_group")
    private String blood;

    @NotBlank(message = "Prescription is required.")
    @Size(max = 255, message = "Prescription must be 255 characters or fewer.")
    @Column(name = "prescription")
    private String prescription;

    @NotBlank(message = "Dosage instructions are required.")
    @Size(max = 255, message = "Dosage instructions must be 255 characters or fewer.")
    @Column(name = "dosage_instructions")
    private String dosageInstructions;

    @NotNull(message = "Fees are required.")
    @PositiveOrZero(message = "Fees must be zero or more.")
    @Digits(integer = 10, fraction = 2, message = "Fees must have no more than two decimal places.")
    @Column(name = "fees", precision = 12, scale = 2)
    private BigDecimal fees;

    @NotBlank(message = "Urgency is required.")
    @Pattern(regexp = "(?i)^(low|medium|high)$", message = "Urgency must be low, medium, or high.")
    @Column(name = "urgency")
    private String urgency;

    public Patient(UUID id, String name, Integer age, String blood, String prescription, String dose, BigDecimal fees,
            String urgency) {
        super();
        this.id = id;
        this.name = name;
        this.age = age;
        this.blood = blood;
        this.prescription = prescription;
        this.dosageInstructions = dose;
        this.fees = fees;
        this.urgency = urgency;
    }

    public Patient() {
        super();
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getAge() {
        return age;
    }

    public void setAge(Integer age) {
        this.age = age;
    }

    public String getBlood() {
        return blood;
    }

    public void setBlood(String blood) {
        this.blood = blood;
    }

    public String getPrescription() {
        return prescription;
    }

    public void setPrescription(String prescription) {
        this.prescription = prescription;
    }

    public String getDose() {
        return dosageInstructions;
    }

    public void setDose(String dose) {
        this.dosageInstructions = dose;
    }

    public BigDecimal getFees() {
        return fees;
    }

    public void setFees(BigDecimal fees) {
        this.fees = fees;
    }

    public String getUrgency() {
        return urgency;
    }

    public void setUrgency(String urgency) {
        this.urgency = urgency;
    }
}

