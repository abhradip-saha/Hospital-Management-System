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
import com.Hospital.Management.System.validation.ValidPhoneNumber;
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

    public Appointment(UUID id, String name, Integer age, String symptoms, String phoneNumber) {
        super();
        this.id = id;
        this.name = name;
        this.age = age;
        this.symptoms = symptoms;
        this.phoneNumber = phoneNumber;
    }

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
}
