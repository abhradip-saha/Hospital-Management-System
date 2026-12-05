package com.Hospital.Management.System.doclogin.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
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

    @NotBlank(message = "Age is required.")
    @Pattern(regexp = "\\d+", message = "Age must be a non-negative whole number.")
    @Size(max = 255, message = "Age must be 255 characters or fewer.")
    private String age;

    @NotBlank(message = "Symptoms are required.")
    @Size(max = 255, message = "Symptoms must be 255 characters or fewer.")
    private String symptoms;

    @NotBlank(message = "Number is required.")
    @Size(max = 255, message = "Number must be 255 characters or fewer.")
    private String number;

    public Appointment(UUID id, String name, String age, String symptoms, String number) {
        super();
        this.id = id;
        this.name = name;
        this.age = age;
        this.symptoms = symptoms;
        this.number = number;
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

    public String getAge() {
        return age;
    }

    public void setAge(String age) {
        this.age = age;
    }

    public String getSymptoms() {
        return symptoms;
    }

    public void setSymptoms(String symptoms) {
        this.symptoms = symptoms;
    }

    public String getNumber() {
        return number;
    }

    public void setNumber(String number) {
        this.number = number;
    }
}
