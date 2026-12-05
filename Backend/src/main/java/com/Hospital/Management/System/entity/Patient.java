package com.Hospital.Management.System.entity;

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
@Table(name = "patients")
public class Patient {
    @Id
    @GeneratedValue(strategy = jakarta.persistence.GenerationType.UUID)
    private UUID id;

    @NotBlank(message = "Name is required.")
    @Size(max = 255, message = "Name must be 255 characters or fewer.")
    @Column(name = "first_name")
    private String name;

    @NotBlank(message = "Age is required.")
    @Pattern(regexp = "\\d+", message = "Age must be a non-negative whole number.")
    @Size(max = 255, message = "Age must be 255 characters or fewer.")
    @Column(name = "age")
    private String age;

    @NotBlank(message = "Blood group is required.")
    @Size(max = 255, message = "Blood group must be 255 characters or fewer.")
    @Column(name = "blood_group")
    private String blood;

    @NotBlank(message = "Prescription is required.")
    @Size(max = 255, message = "Prescription must be 255 characters or fewer.")
    @Column(name = "prescription")
    private String prescription;

    @NotBlank(message = "Dose is required.")
    @Size(max = 255, message = "Dose must be 255 characters or fewer.")
    @Column(name = "dose")
    private String dose;

    @NotBlank(message = "Fees are required.")
    @Pattern(regexp = "\\d+(\\.\\d{1,2})?", message = "Fees must be a non-negative amount with up to two decimal places.")
    @Size(max = 255, message = "Fees must be 255 characters or fewer.")
    @Column(name = "fees")
    private String fees;

    @NotBlank(message = "Urgency is required.")
    @Size(max = 255, message = "Urgency must be 255 characters or fewer.")
    @Column(name = "urgency")
    private String urgency;

    public Patient(UUID id, String name, String age, String blood, String prescription, String dose, String fees,
            String urgency) {
        super();
        this.id = id;
        this.name = name;
        this.age = age;
        this.blood = blood;
        this.prescription = prescription;
        this.dose = dose;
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

    public String getAge() {
        return age;
    }

    public void setAge(String age) {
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
        return dose;
    }

    public void setDose(String dose) {
        this.dose = dose;
    }

    public String getFees() {
        return fees;
    }

    public void setFees(String fees) {
        this.fees = fees;
    }

    public String getUrgency() {
        return urgency;
    }

    public void setUrgency(String urgency) {
        this.urgency = urgency;
    }
}

