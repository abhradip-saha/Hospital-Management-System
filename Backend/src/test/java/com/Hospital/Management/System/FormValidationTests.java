package com.Hospital.Management.System;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Set;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.entity.Medicine;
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
    void rejectsBlankPatientNameNegativeAgeAndInvalidFees() {
        Patient patient = validPatient();
        patient.setName(" ");
        patient.setAge("-1");
        patient.setFees("-0.01");

        Set<ConstraintViolation<Patient>> violations = validator.validate(patient);

        assertTrue(hasViolation(violations, "name"));
        assertTrue(hasViolation(violations, "age"));
        assertTrue(hasViolation(violations, "fees"));
    }

    @Test
    void rejectsInvalidAppointmentAge() {
        Appointment appointment = new Appointment();
        appointment.setName("Taylor");
        appointment.setAge("not a number");
        appointment.setSymptoms("Headache");
        appointment.setNumber("5550100");

        assertTrue(hasViolation(validator.validate(appointment), "age"));
    }

    @Test
    void rejectsMedicineStockThatIsNotAWholeNumber() {
        Medicine medicine = new Medicine();
        medicine.setDrugName("Paracetamol");
        medicine.setStock("1.5");

        assertTrue(hasViolation(validator.validate(medicine), "stock"));
    }

    @Test
    void acceptsValidFormValues() {
        Appointment appointment = new Appointment();
        appointment.setName("Taylor");
        appointment.setAge("35");
        appointment.setSymptoms("Headache");
        appointment.setNumber("5550100");

        Medicine medicine = new Medicine();
        medicine.setDrugName("Paracetamol");
        medicine.setStock("20");

        assertTrue(validator.validate(validPatient()).isEmpty());
        assertTrue(validator.validate(appointment).isEmpty());
        assertTrue(validator.validate(medicine).isEmpty());
    }

    private static Patient validPatient() {
        Patient patient = new Patient();
        patient.setName("Taylor");
        patient.setAge("35");
        patient.setBlood("O+");
        patient.setPrescription("Medication");
        patient.setDose("Once daily");
        patient.setFees("25.50");
        patient.setUrgency("Normal");
        return patient;
    }

    private static boolean hasViolation(Set<? extends ConstraintViolation<?>> violations, String property) {
        return violations.stream()
                .anyMatch(violation -> violation.getPropertyPath().toString().equals(property));
    }
}
