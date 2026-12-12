package com.Hospital.Management.System;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.entity.Medicine;
import com.Hospital.Management.System.controller.AdminDoctorController;
import com.Hospital.Management.System.entity.Patient;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

class FormValidationTests {
    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        validatorFactory = Validation.buildDefaultValidatorFactory();
        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidatorFactory() {
        validatorFactory.close();
    }

    @Test
    void rejectsBlankPatientNameNegativeAgeAndBlankPatientUsername() {
        Patient patient = validPatient();
        patient.setName(" ");
        patient.setAge(-1);
        patient.setUsername(" ");

        Set<ConstraintViolation<Patient>> violations = validator.validate(patient);

        assertTrue(hasViolation(violations, "name"));
        assertTrue(hasViolation(violations, "age"));
        assertTrue(hasViolation(violations, "username"));
    }

    @Test
    void rejectsInvalidAppointmentAge() {
        Appointment appointment = new Appointment();
        appointment.setName("Taylor");
        appointment.setAge(-1);
        appointment.setSymptoms("Headache");
        appointment.setPhoneNumber("+14155552671");

        Set<ConstraintViolation<Appointment>> violations = validator.validate(appointment);
        assertTrue(hasViolation(violations, "age"));
    }

    @Test
    void rejectsAppointmentPhoneNumbersThatAreNotValidInternationalNumbers() {
        Appointment appointment = new Appointment();
        appointment.setName("Taylor");
        appointment.setAge(35);
        appointment.setSymptoms("Headache");
        appointment.setPhoneNumber("9876543210");

        assertTrue(hasViolation(validator.validate(appointment), "phoneNumber"));
    }

    @Test
    void rejectsMedicineStockThatIsNotAWholeNumber() {
        Medicine medicine = new Medicine();
        medicine.setDrugName("Paracetamol");
        medicine.setStock(-1);

        assertTrue(hasViolation(validator.validate(medicine), "stock"));
    }

    @Test
    void rejectsNegativeMedicinePricesAndMoreThanTwoDecimalPlaces() {
        Medicine medicine = new Medicine();
        medicine.setDrugName("Paracetamol");
        medicine.setStock(10);
        medicine.setPrice(new BigDecimal("-0.01"));
        assertTrue(hasViolation(validator.validate(medicine), "price"));

        medicine.setPrice(new BigDecimal("12.345"));
        assertTrue(hasViolation(validator.validate(medicine), "price"));
    }

    @Test
    void rejectsInvalidMedicineGstRates() {
        Medicine medicine = new Medicine();
        medicine.setDrugName("Paracetamol");
        medicine.setStock(10);
        medicine.setPrice(new BigDecimal("12.50"));
        medicine.setGstRate(new BigDecimal("100.01"));

        Set<ConstraintViolation<Medicine>> violations = validator.validate(medicine);
        assertTrue(hasViolation(violations, "gstRate"));

        medicine.setGstRate(new BigDecimal("5.001"));
        assertTrue(hasViolation(validator.validate(medicine), "gstRate"));
    }

    @Test
    void rejectsBloodGroupsOutsideTheSupportedOptions() {
        Patient patient = validPatient();
        patient.setBlood("C+");

        Set<ConstraintViolation<Patient>> violations = validator.validate(patient);

        assertTrue(hasViolation(violations, "blood"));
    }

    @Test
    void rejectsAppointmentUrgencyOutsideTheSupportedOptions() {
        Appointment appointment = validAppointment();
        appointment.setUrgency("urgent");

        assertTrue(hasViolation(validator.validate(appointment), "urgency"));
    }

    @Test
    void rejectsPastAppointmentDatesAndUnknownStatuses() {
        Appointment appointment = validAppointment();
        appointment.setAppointmentDate(LocalDate.of(2000, 1, 1));
        appointment.setAppointmentStatus("booked");

        Set<ConstraintViolation<Appointment>> violations = validator.validate(appointment);

        assertTrue(hasViolation(violations, "appointmentDate"));
        assertTrue(hasViolation(violations, "appointmentStatus"));
    }

    @Test
    void rejectsAppointmentFeesBelowZeroOrWithMoreThanTwoDecimalPlaces() {
        Appointment appointment = validAppointment();
        appointment.setFees(new BigDecimal("-0.01"));

        assertTrue(hasViolation(validator.validate(appointment), "fees"));

        appointment.setFees(new BigDecimal("25.501"));

        assertTrue(hasViolation(validator.validate(appointment), "fees"));
    }

    @Test
    void requiresDoctorFeeToBeGreaterThanZero() {
        AdminDoctorController.CreateDoctorRequest request = new AdminDoctorController.CreateDoctorRequest(
                "Ada",
                "Lovelace",
                36,
                "Cardiology",
                "ada@example.com",
                "+14155552671",
                BigDecimal.ZERO,
                "doctor1",
                "correct-horse-battery");

        assertTrue(hasViolation(validator.validate(request), "doctorFee"));
    }

    @Test
    void allowsOptionalPatientEmailButRejectsMalformedEmail() {
        Patient patient = validPatient();
        patient.setEmail(null);

        assertTrue(validator.validate(patient).isEmpty());

        patient.setEmail("invalid-email");

        assertTrue(hasViolation(validator.validate(patient), "email"));
    }

    @Test
    void requiresPatientPhoneAndUsername() {
        Patient patient = validPatient();
        patient.setPhoneNumber("");
        patient.setUsername("");

        Set<ConstraintViolation<Patient>> violations = validator.validate(patient);

        assertTrue(hasViolation(violations, "phoneNumber"));
        assertTrue(hasViolation(violations, "username"));
    }

    @Test
    void acceptsValidFormValues() {
        Appointment appointment = validAppointment();

        Medicine medicine = new Medicine();
        medicine.setDrugName("Paracetamol");
        medicine.setStock(20);
        medicine.setPrice(new BigDecimal("12.50"));

        assertTrue(validator.validate(validPatient()).isEmpty());
        assertTrue(validator.validate(appointment).isEmpty());
        assertTrue(validator.validate(medicine).isEmpty());
    }

    private static Patient validPatient() {
        Patient patient = new Patient();
        patient.setName("Taylor");
        patient.setEmail("taylor@example.com");
        patient.setPhoneNumber("+14155552671");
        patient.setUsername("taylor");
        patient.setAge(35);
        patient.setBlood("O+");
        return patient;
    }

    private static Appointment validAppointment() {
        Appointment appointment = new Appointment();
        appointment.setName("Taylor");
        appointment.setAge(35);
        appointment.setSymptoms("Headache");
        appointment.setPhoneNumber("+14155552671");
        appointment.setDosageInstructions("Once daily");
        appointment.setFees(new BigDecimal("25.50"));
        appointment.setUrgency("medium");
        appointment.setDoctorId(UUID.fromString("550e8400-e29b-41d4-a716-446655440000"));
        appointment.setPatientId("Taylor");
        appointment.setAppointmentStatus("scheduled");
        appointment.setAppointmentDate(LocalDate.now());
        return appointment;
    }

    private static boolean hasViolation(Set<? extends ConstraintViolation<?>> violations, String property) {
        return violations.stream()
                .anyMatch(violation -> violation.getPropertyPath().toString().equals(property));
    }
}
