package com.Hospital.Management.System.entity;

import jakarta.persistence.Column;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "doctors")
public class Doctor {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "first_name", nullable = false, length = 80)
    private String firstName;

    @Column(name = "last_name", nullable = false, length = 80)
    private String lastName;

    @Column(nullable = false)
    private Integer age;

    @Column(nullable = false, length = 120)
    private String specialization;

    @Column(nullable = false, length = 254)
    private String email;

    @Column(name = "phone_number", nullable = false, length = 16)
    private String phoneNumber;

    @Column(name = "doctor_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal doctorFee = BigDecimal.ZERO;

    @OneToOne(fetch = FetchType.LAZY, optional = false, cascade = CascadeType.REMOVE)
    @JoinColumn(name = "user_account_id", nullable = false, unique = true)
    private UserAccount userAccount;

    protected Doctor() {
    }

    public Doctor(
            String firstName,
            String lastName,
            Integer age,
            String specialization,
            String email,
            String phoneNumber,
            UserAccount userAccount) {
        this(firstName, lastName, age, specialization, email, phoneNumber, BigDecimal.ZERO, userAccount);
    }

    public Doctor(
            String firstName,
            String lastName,
            Integer age,
            String specialization,
            String email,
            String phoneNumber,
            BigDecimal doctorFee,
            UserAccount userAccount) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.age = age;
        this.specialization = specialization;
        this.email = email;
        this.phoneNumber = phoneNumber;
        this.doctorFee = doctorFee;
        this.userAccount = userAccount;
    }

    public UUID getId() {
        return id;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public Integer getAge() {
        return age;
    }

    public String getSpecialization() {
        return specialization;
    }

    public String getEmail() {
        return email;
    }

    public String getPhoneNumber() {
        return phoneNumber;
    }

    public BigDecimal getDoctorFee() {
        return doctorFee;
    }

    public UserAccount getUserAccount() {
        return userAccount;
    }

    public void updateProfile(
            String firstName,
            String lastName,
            Integer age,
            String specialization,
            String email,
            String phoneNumber,
            BigDecimal doctorFee) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.age = age;
        this.specialization = specialization;
        this.email = email;
        this.phoneNumber = phoneNumber;
        this.doctorFee = doctorFee;
    }
}
