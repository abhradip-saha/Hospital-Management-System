package com.Hospital.Management.System.doclogin.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Column;
import jakarta.persistence.Transient;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.FutureOrPresent;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.validation.ValidPhoneNumber;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import java.util.Locale;

@Entity 
@Table(
        name = "appointments",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_appointments_date_token",
                columnNames = { "appointment_date", "appointment_token" }))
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

    @Pattern(regexp = "^(A|B|AB|O)[+-]$", message = "Select a valid blood group.")
    @Column(name = "blood_group", length = 3)
    private String blood;

    @NotBlank(message = "Symptoms are required.")
    @Size(max = 255, message = "Symptoms must be 255 characters or fewer.")
    private String symptoms;

    @NotBlank(message = "Phone number is required.")
    @Size(max = 16, message = "Phone number must be in E.164 format.")
    @ValidPhoneNumber
    @Column(name = "phonenumber")
    private String phoneNumber;

    @Size(max = 255, message = "Dosage instructions must be 255 characters or fewer.")
    @Column(name = "dosage_instructions")
    private String dosageInstructions;

    @NotNull(message = "Fees are required.")
    @PositiveOrZero(message = "Fees must be zero or more.")
    @Digits(integer = 10, fraction = 2, message = "Fees must have no more than two decimal places.")
    @Column(name = "fees", precision = 12, scale = 2)
    private BigDecimal fees;

    @NotBlank(message = "Appointment status is required.")
    @Pattern(
            regexp = "(?i)^(pending|scheduled|completed|missed|cancelled)$",
            message = "Appointment status must be pending, scheduled, completed, missed, or cancelled.")
    @Column(name = "appointment_status", nullable = false, length = 16)
    private String appointmentStatus = "scheduled";

    @NotBlank(message = "Urgency is required.")
    @Pattern(regexp = "(?i)^(low|medium|high)$", message = "Urgency must be low, medium, or high.")
    @Column(name = "urgency")
    private String urgency;

    @ManyToOne(optional = false)
    @JoinColumn(
            name = "doctor_id",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_appointments_doctor"))
    private Doctor doctor;

    @Transient
    private UUID requestedDoctorId;

    @NotBlank(message = "Patient name is required.")
    @Size(max = 255, message = "Patient name must be 255 characters or fewer.")
    @Column(name = "booked_by", nullable = false, length = 255)
    private String patientId;

    @Column(name = "patient_username", length = 64)
    private String patientUsername;

    @NotNull(message = "Appointment date is required.")
    @FutureOrPresent(message = "Appointment date must be today or in the future.")
    @Column(name = "appointment_date", nullable = false)
    private LocalDate appointmentDate;

    @Column(name = "appointment_token", nullable = false)
    private Integer appointmentToken;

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

    public String getBlood() {
        return blood;
    }

    public void setBlood(String blood) {
        this.blood = blood;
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

    public String getAppointmentStatus() {
        return appointmentStatus;
    }

    public void setAppointmentStatus(String appointmentStatus) {
        this.appointmentStatus = appointmentStatus == null
                ? null
                : appointmentStatus.trim().toLowerCase(Locale.ROOT);
    }

    public String getUrgency() {
        return urgency;
    }

    public void setUrgency(String urgency) {
        this.urgency = urgency;
    }

    @JsonIgnore
    public Doctor getDoctor() {
        return doctor;
    }

    public void setDoctor(Doctor doctor) {
        this.doctor = doctor;
    }

    @NotNull(message = "A doctor is required.")
    public UUID getDoctorId() {
        return doctor != null ? doctor.getId() : requestedDoctorId;
    }

    public void setDoctorId(UUID doctorId) {
        this.requestedDoctorId = doctorId;
    }

    public String getDoctorName() {
        return doctor == null ? null : doctor.getFirstName() + " " + doctor.getLastName();
    }

    public String getPatientId() {
        return patientId;
    }

    public void setPatientId(String patientId) {
        this.patientId = patientId;
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public String getPatientUsername() {
        return patientUsername;
    }

    public void setPatientUsername(String patientUsername) {
        this.patientUsername = patientUsername;
    }

    public String getPatientName() {
        return name;
    }

    public LocalDate getAppointmentDate() {
        return appointmentDate;
    }

    public void setAppointmentDate(LocalDate appointmentDate) {
        this.appointmentDate = appointmentDate;
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    public Integer getAppointmentToken() {
        return appointmentToken;
    }

    public void setAppointmentToken(Integer appointmentToken) {
        this.appointmentToken = appointmentToken;
    }
}
