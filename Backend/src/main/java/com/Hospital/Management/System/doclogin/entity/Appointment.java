package com.Hospital.Management.System.doclogin.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Digits;
import com.Hospital.Management.System.validation.ValidPhoneNumber;
import java.math.BigDecimal;
import java.util.UUID;

@Entity 
@Table(name = "appointments") 
public class Appointment {
    @Id 
    @GeneratedValue(strategy = jakarta.persistence.GenerationType.UUID)
    private UUID id;

    @NotBlank(message = "Name is required.")
    @Size(max = 255, message = "Name must be 255 characters or fewer.")
    private String name;

    @NotNull(message = "Age is required.")
    @PositiveOrZero(message = "Age must be zero or more.")
    private Integer age;

    @NotBlank(message = "Symptoms are required.")
    @Size(max = 255, message = "Symptoms must be 255 characters or fewer.")
    private String symptoms;

    @NotBlank(message = "Phone number is required.")
    @Size(max = 16, message = "Phone number must be in E.164 format.")
    @ValidPhoneNumber
    @Column(name = "phonenumber")
    private String phoneNumber;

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

    public Appointment() {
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

    public String getSymptoms() {
        return symptoms;
    }

    public void setSymptoms(String symptoms) {
        this.symptoms = symptoms;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getDosageInstructions() {
        return dosageInstructions;
    }

    public void setDosageInstructions(String dosageInstructions) {
        this.dosageInstructions = dosageInstructions;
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
