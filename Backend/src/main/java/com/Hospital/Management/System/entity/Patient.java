package com.Hospital.Management.System.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import com.Hospital.Management.System.validation.ValidPhoneNumber;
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

    @Email(message = "Enter a valid email address.")
    @Size(max = 254, message = "Email must be 254 characters or fewer.")
    @Column(name = "email")
    private String email;

    @NotBlank(message = "Phone number is required.")
    @Size(max = 16, message = "Phone number must be in E.164 format.")
    @ValidPhoneNumber
    @Column(name = "phone_number")
    private String phoneNumber;

    @NotBlank(message = "Username is required.")
    @Pattern(regexp = "^[A-Za-z0-9._-]{3,64}$", message = "Username must be 3-64 letters, numbers, dots, underscores, or hyphens.")
    @Column(name = "username")
    private String username;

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

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public void setPhoneNumber(String phoneNumber) {
        this.phoneNumber = phoneNumber;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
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

}

