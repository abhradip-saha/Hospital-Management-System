package com.Hospital.Management.System;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.Hospital.Management.System.doclogin.entity.Medicine;
import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.doclogin.repository.MedicineRepository;
import com.Hospital.Management.System.medicinesales.repository.MedicineSaleRepository;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HospitalManagementSystemApplicationTests {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private MedicineSaleRepository medicineSaleRepository;

    @Autowired
    private AppointmentsRepository appointmentsRepository;

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private PatientRepository patientRepository;

    @Test
    void patientsAndDoctorsCanSignInWithTheirEmailAddress() throws Exception {
        String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 8);
        String doctorUsername = "doctor-" + suffix;
        String doctorEmail = "doctor-" + suffix + "@example.com";
        String patientUsername = "patient-" + suffix;
        String patientEmail = "patient-" + suffix + "@example.com";
        String adminToken = adminAccessToken();

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName":"Ada",
                                  "lastName":"Lovelace",
                                  "age":36,
                                  "specialization":"Cardiology",
                                  "email":"%s",
                                  "phoneNumber":"+14155552671",
                                  "doctorFee":125.00,
                                  "username":"%s",
                                  "password":"doctor-password-123"
                                }
                                """.formatted(doctorEmail, doctorUsername)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/patient-signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Casey Patient",
                                  "email":"%s",
                                  "phoneNumber":"+14155552674",
                                  "age":29,
                                  "blood":"A+",
                                  "username":"%s",
                                  "password":"patient-password-123"
                                }
                                """.formatted(patientEmail, patientUsername)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/patient-signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Patient Without Email",
                                  "phoneNumber":"+14155552675",
                                  "age":30,
                                  "blood":"B+",
                                  "username":"no-email-%s",
                                  "password":"patient-password-123"
                                }
                                """.formatted(suffix)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").value("Email is required."));

        mockMvc.perform(post("/api/auth/patient-signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Another Patient",
                                  "email":"%s",
                                  "phoneNumber":"+14155552675",
                                  "age":30,
                                  "blood":"B+",
                                  "username":"another-%s",
                                  "password":"patient-password-123"
                                }
                                """.formatted(patientEmail.toUpperCase(Locale.ROOT), suffix)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email is not unique."));

        mockMvc.perform(post("/api/auth/patient-signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Another Patient",
                                  "email":"%s",
                                  "phoneNumber":"+14155552675",
                                  "age":30,
                                  "blood":"B+",
                                  "username":"staff-email-%s",
                                  "password":"patient-password-123"
                                }
                                """.formatted(doctorEmail, suffix)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Email is not unique."));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"doctor-password-123"}
                                """.formatted(doctorEmail.toUpperCase(Locale.ROOT))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(doctorUsername))
                .andExpect(jsonPath("$.role").value("DOCTOR"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"patient-password-123"}
                                """.formatted(patientEmail.toUpperCase(Locale.ROOT))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value(patientUsername))
                .andExpect(jsonPath("$.role").value("PATIENT"));
    }

    @Test
    void duplicateDoctorUsernameReturnsConflictForAdmin() throws Exception {
        String token = adminAccessToken();
        String request = """
                {
                  "firstName":"Ada",
                  "lastName":"Lovelace",
                  "age":36,
                  "specialization":"Cardiology",
                  "email":"ada@example.com",
                  "phoneNumber":"+14155552671",
                  "doctorFee":125.00,
                  "username":"abhradip-saha",
                  "password":"Abcd1234"
                }
                """;

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated());

        MvcResult duplicateResult = mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isConflict())
                .andReturn();
        assertTrue(duplicateResult.getResponse().getContentAsString()
                .contains("\"message\":\"Username is not unique.\""));

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request.replace("abhradip-saha", "doctor-two").replace("Abcd1234", "Abcd123")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void medicineNamesMustBeUniqueOnCreateAndStockAndPriceCanBeUpdated() throws Exception {
        medicineRepository.deleteAll();
        String token = adminAccessToken();

        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Paracetamol","stock":20,"price":12.50}
                                """))
                .andExpect(status().isOk());

        MvcResult duplicateCreate = mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":" paracetamol ","stock":10,"price":10.00}
                                """))
                .andExpect(status().isConflict())
                .andReturn();
        assertTrue(duplicateCreate.getResponse().getContentAsString()
                .contains("\"message\":\"Medicine name is not unique.\""));

        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Ibuprofen","stock":5,"price":4.00}
                                """))
                .andExpect(status().isOk());
        Medicine ibuprofen = medicineRepository.findAll().stream()
                .filter(medicine -> medicine.getDrugName().equals("Ibuprofen"))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(patch("/api/medicines/{id}", ibuprofen.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"stock":7}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.drugName").value("Ibuprofen"))
                .andExpect(jsonPath("$.stock").value(7))
                .andExpect(jsonPath("$.price").value(4.0));

        mockMvc.perform(patch("/api/medicines/{id}", ibuprofen.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"price":6.99}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.price").value(6.99));

        mockMvc.perform(patch("/api/medicines/{id}", ibuprofen.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":" Ibuprofen Plus "}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.drugName").value("Ibuprofen Plus"));

        mockMvc.perform(patch("/api/medicines/{id}", ibuprofen.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Paracetamol"}
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void medicineProfileCanManageMedicinesButCannotAccessOtherStaffApis() throws Exception {
        medicineRepository.deleteAll();
        String token = accessToken("medicine", "hospital-medicine-password", "MEDICINE");

        mockMvc.perform(get("/api/medicines")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Medicine-profile test","stock":4,"price":2.50}
                                """))
                .andExpect(status().isOk());

        Medicine medicine = medicineRepository.findAll().stream()
                .filter(candidate -> candidate.getDrugName().equals("Medicine-profile test"))
                .findFirst()
                .orElseThrow();
        mockMvc.perform(patch("/api/medicines/{id}", medicine.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"stock":5}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(5));
        mockMvc.perform(delete("/api/medicines/delete/{id}", medicine.getId())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/doctors")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/patients")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    @Test
    void medicineSalesAtomicallyDeductStockAndKeepReceiptTaxSnapshots() throws Exception {
        medicineSaleRepository.deleteAll();
        medicineRepository.deleteAll();
        String adminToken = adminAccessToken();
        String medicineToken = accessToken("medicine", "hospital-medicine-password", "MEDICINE");

        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "drugName":"Sale test medicine",
                                  "stock":5,
                                  "price":12.50,
                                  "gstRate":5.00
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.gstRate").value(5.0));

        Medicine medicine = medicineRepository.findAll().stream()
                .filter(candidate -> candidate.getDrugName().equals("Sale test medicine"))
                .findFirst()
                .orElseThrow();

        MvcResult saleResult = mockMvc.perform(post("/api/medicine-sales")
                        .header("Authorization", "Bearer " + medicineToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "customerName":"Walk-in buyer",
                                  "items":[
                                    {"medicineId":"%s","quantity":1},
                                    {"medicineId":"%s","quantity":1}
                                  ]
                                }
                                """.formatted(medicine.getId(), medicine.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerName").value("Walk-in buyer"))
                .andExpect(jsonPath("$.subtotal").value(25.0))
                .andExpect(jsonPath("$.taxTotal").value(1.25))
                .andExpect(jsonPath("$.total").value(26.25))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].gstRate").value(5.0))
                .andExpect(jsonPath("$.items[0].lineTax").value(1.25))
                .andReturn();

        String saleId = Pattern.compile("\"id\":\"([^\"]+)\"")
                .matcher(saleResult.getResponse().getContentAsString())
                .results()
                .findFirst()
                .orElseThrow()
                .group(1);
        assertTrue(medicineRepository.findById(medicine.getId()).orElseThrow().getStock() == 3);

        mockMvc.perform(patch("/api/medicines/{id}", medicine.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Updated sale medicine","price":99.00,"gstRate":12.00}
                                """))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/medicine-sales/{id}", saleId)
                        .header("Authorization", "Bearer " + medicineToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].medicineName").value("Sale test medicine"))
                .andExpect(jsonPath("$.items[0].unitPrice").value(12.50))
                .andExpect(jsonPath("$.items[0].gstRate").value(5.0))
                .andExpect(jsonPath("$.total").value(26.25));

        mockMvc.perform(get("/api/medicine-sales")
                        .header("Authorization", "Bearer " + medicineToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.content[0].itemCount").value(1))
                .andExpect(jsonPath("$.content[0].total").value(26.25));

        mockMvc.perform(post("/api/medicine-sales")
                        .header("Authorization", "Bearer " + medicineToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"items":[{"medicineId":"%s","quantity":4}]}
                                """.formatted(medicine.getId())))
                .andExpect(status().isConflict());
        assertTrue(medicineRepository.findById(medicine.getId()).orElseThrow().getStock() == 3);
        assertTrue(medicineSaleRepository.count() == 1);

        mockMvc.perform(get("/api/medicine-sales/dashboard")
                        .header("Authorization", "Bearer " + medicineToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.todaySaleCount").value(1))
                .andExpect(jsonPath("$.todaySalesTotal").value(26.25))
                .andExpect(jsonPath("$.todayTaxTotal").value(1.25))
                .andExpect(jsonPath("$.outOfStockCount").value(0));
    }

    @Test
    void appointmentTokensResetDailyAndDoctorDirectoryIsAvailableToDoctors() throws Exception {
        appointmentsRepository.deleteAll();
        patientRepository.deleteAll();
        String adminToken = adminAccessToken();
        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName":"Grace",
                                  "lastName":"Hopper",
                                  "age":40,
                                  "specialization":"General Medicine",
                                  "email":"grace@example.com",
                                  "phoneNumber":"+14155552672",
                                  "doctorFee":100.00,
                                  "username":"token-doctor",
                                  "password":"Abcd1234"
                                }
                                """))
                .andExpect(status().isCreated());

        Doctor doctor = doctorRepository.findAllByOrderByLastNameAscFirstNameAsc().stream()
                .filter(candidate -> candidate.getUserAccount().getUsername().equals("token-doctor"))
                .findFirst()
                .orElseThrow();
        String doctorToken = accessToken("token-doctor", "Abcd1234", "DOCTOR");

        mockMvc.perform(get("/api/doctors")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").exists());
        mockMvc.perform(get("/api/doctors/me")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Grace"))
                .andExpect(jsonPath("$.username").value("token-doctor"));
        mockMvc.perform(patch("/api/doctors/me")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"grace.updated@example.com"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("grace.updated@example.com"));
        mockMvc.perform(patch("/api/doctors/me")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"not-the-doctor"}
                                """))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/doctors/me")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"doctorFee":0}
                                """))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/admin/doctors")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/medicines")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/medicines/{id}", "00000000-0000-0000-0000-000000000000")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/medicines/delete/{id}", "00000000-0000-0000-0000-000000000000")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/patients/insert")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Taylor",
                                  "age":35,
                                  "blood":"O+",
                                  "email":null,
                                  "phoneNumber":"+14155552671",
                                  "username":"patient-one"
                                }
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/patients")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].username").value("patient-one"));
        Patient patient = patientRepository.findAll().stream()
                .filter(candidate -> candidate.getUsername().equals("patient-one"))
                .findFirst()
                .orElseThrow();
        mockMvc.perform(patch("/api/patients/update/{id}", patient.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"taylor.updated@example.com"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("taylor.updated@example.com"))
                .andExpect(jsonPath("$.name").value("Taylor"));

        String firstDay = "2099-01-01";
        String secondDay = "2099-01-02";
        createAppointment(adminToken, doctor.getId().toString(), patient.getId().toString(), firstDay, "one")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appointmentToken").value(1))
                .andExpect(jsonPath("$.appointmentStatus").value("scheduled"))
                .andExpect(jsonPath("$.fees").value(100.0));
        createAppointment(adminToken, doctor.getId().toString(), patient.getId().toString(), firstDay, "two")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appointmentToken").value(2));
        createAppointment(adminToken, doctor.getId().toString(), patient.getId().toString(), secondDay, "three")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appointmentToken").value(1));
        createAppointment(adminToken, doctor.getId().toString(), patient.getId().toString(),
                "2000-01-01", "past")
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "firstName":"Katherine",
                                  "lastName":"Johnson",
                                  "age":38,
                                  "specialization":"Pediatrics",
                                  "email":"katherine@example.com",
                                  "phoneNumber":"+14155552673",
                                  "doctorFee":175.00,
                                  "username":"other-token-doctor",
                                  "password":"Abcd1234"
                                }
                                """))
                .andExpect(status().isCreated());
        Doctor otherDoctor = doctorRepository.findAllByOrderByLastNameAscFirstNameAsc().stream()
                .filter(candidate -> candidate.getUserAccount().getUsername().equals("other-token-doctor"))
                .findFirst()
                .orElseThrow();
        createAppointment(adminToken, otherDoctor.getId().toString(), patient.getId().toString(),
                "2099-01-03", "other doctor")
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/appointments")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].doctorId").exists())
                .andExpect(jsonPath("$[0].doctorName").exists())
                .andExpect(jsonPath("$[0].patientId").value(patient.getName()))
                .andExpect(jsonPath("$[0].patientName").value(patient.getName()));

        mockMvc.perform(get("/api/appointments")
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
        String otherAppointmentId = appointmentsRepository.findAllByDoctor_Id(otherDoctor.getId())
                .get(0).getId().toString();
        mockMvc.perform(get("/api/appointments/{id}", otherAppointmentId)
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/appointments/insert")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/appointments/book")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());
        Appointment doctorAppointment = appointmentsRepository
                .findAllByDoctor_Id(doctor.getId()).get(0);
        mockMvc.perform(patch("/api/appointments/update/{id}", doctorAppointment.getId())
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "dosageInstructions":"Twice daily",
                                  "appointmentStatus":"completed",
                                  "appointmentDate":"2099-01-04"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Taylor"))
                .andExpect(jsonPath("$.symptoms").value("Headache"))
                .andExpect(jsonPath("$.appointmentStatus").value("completed"))
                .andExpect(jsonPath("$.dosageInstructions").value("Twice daily"))
                .andExpect(jsonPath("$.appointmentDate").value("2099-01-04"))
                .andExpect(jsonPath("$.fees").value(100.0));
        mockMvc.perform(delete("/api/appointments/delete/{id}", doctor.getId())
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/admin/doctors/{id}", doctor.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"doctorFee":200.00}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/appointments/{id}", doctorAppointment.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fees").value(200.0));

        mockMvc.perform(post("/api/auth/patient-signup")
                        .header("Authorization", "Bearer stale-session-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Casey Patient",
                                  "email":"casey@example.com",
                                  "phoneNumber":"+14155552674",
                                  "age":29,
                                  "blood":"A+",
                                  "username":"patient-booking-user",
                                  "password":"patient-password-123"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Casey Patient"));
        String patientToken = accessToken(
                "patient-booking-user", "patient-password-123", "PATIENT");

        mockMvc.perform(get("/api/patients/me")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phoneNumber").value("+14155552674"));
        mockMvc.perform(get("/api/doctors")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/doctors/me")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/doctors/me")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"firstName":"Unauthorized"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/patients")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/patients/insert")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/appointments/book")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                          "name":"Jordan Patient",
                          "age":18,
                          "blood":"AB+",
                          "phoneNumber":"+14155552675",
                                  "doctorId":"%s",
                                  "symptoms":"Persistent cough",
                                  "urgency":"medium",
                                  "appointmentDate":"2099-01-05"
                                }
                                """.formatted(doctor.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.patientId").value("Casey Patient"))
                .andExpect(jsonPath("$.patientName").value("Jordan Patient"))
                .andExpect(jsonPath("$.name").value("Jordan Patient"))
                .andExpect(jsonPath("$.age").value(18))
                .andExpect(jsonPath("$.blood").value("AB+"))
                .andExpect(jsonPath("$.phoneNumber").value("+14155552675"))
                .andExpect(jsonPath("$.fees").value(200.0))
                .andExpect(jsonPath("$.appointmentStatus").value("pending"))
                .andExpect(jsonPath("$.appointmentToken").value(1))
                .andExpect(jsonPath("$.dosageInstructions").value(""));

        Appointment patientAppointment = appointmentsRepository
                .findAllByPatientUsername("patient-booking-user").get(0);
        mockMvc.perform(get("/api/appointments")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].appointmentStatus").value("pending"));
        mockMvc.perform(get("/api/appointments/{id}", otherAppointmentId)
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(patch("/api/appointments/update/{id}", otherAppointmentId)
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"symptoms":"Unauthorized change"}
                                """))
                .andExpect(status().isNotFound());
        mockMvc.perform(patch("/api/appointments/update/{id}", patientAppointment.getId())
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "symptoms":"Updated cough",
                                  "urgency":"high",
                                  "appointmentDate":"2099-01-06"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.symptoms").value("Updated cough"))
                .andExpect(jsonPath("$.urgency").value("high"))
                .andExpect(jsonPath("$.appointmentDate").value("2099-01-06"))
                .andExpect(jsonPath("$.appointmentStatus").value("pending"))
                .andExpect(jsonPath("$.patientId").value("Casey Patient"));
        mockMvc.perform(patch("/api/appointments/update/{id}", patientAppointment.getId())
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"doctorId":"%s"}
                                """.formatted(doctor.getId())))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/appointments/update/{id}", patientAppointment.getId())
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"appointmentStatus":"cancelled"}
                                """))
                .andExpect(status().isBadRequest());
        mockMvc.perform(patch("/api/appointments/update/{id}", patientAppointment.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"appointmentStatus":"scheduled"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appointmentStatus").value("scheduled"));
        mockMvc.perform(patch("/api/doctors/me")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"doctorFee":250.00}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.doctorFee").value(250.0));
        mockMvc.perform(get("/api/appointments/{id}", patientAppointment.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fees").value(250.0));
        mockMvc.perform(delete("/api/appointments/delete/{id}", otherAppointmentId)
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/appointments/delete/{id}", patientAppointment.getId())
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.Deleted").value(true));
        mockMvc.perform(get("/api/appointments")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(patch("/api/patients/me")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name":"Casey Updated",
                                  "age":30,
                                  "blood":"B+",
                                  "email":"casey.updated@example.com",
                                  "phoneNumber":"+14155552676"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Casey Updated"))
                .andExpect(jsonPath("$.age").value(30))
                .andExpect(jsonPath("$.blood").value("B+"))
                .andExpect(jsonPath("$.email").value("casey.updated@example.com"))
                .andExpect(jsonPath("$.phoneNumber").value("+14155552676"));
        mockMvc.perform(patch("/api/patients/me")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"different-account"}
                                """))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/patients/me")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("patient-booking-user"));
        mockMvc.perform(delete("/api/patients/delete/{id}", patient.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));
        assertTrue(appointmentsRepository.findAllByPatientUsername(patient.getUsername()).isEmpty());
        assertTrue(appointmentsRepository.findAll().isEmpty());
        mockMvc.perform(get("/api/patients/{id}", patient.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNotFound());
    }

    private org.springframework.test.web.servlet.ResultActions createAppointment(
            String token,
            String doctorId,
            String patientId,
            String appointmentDate,
            String nameSuffix) throws Exception {
        return mockMvc.perform(post("/api/appointments/insert")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {
                          "name":"Taylor %s",
                          "age":35,
                          "symptoms":"Headache",
                          "phoneNumber":"+14155552671",
                          "dosageInstructions":"Once daily",
                          "fees":25.50,
                          "urgency":"medium",
                          "doctorId":"%s",
                          "patientId":"%s",
                          "appointmentStatus":"scheduled",
                          "appointmentDate":"%s"
                        }
                        """.formatted(nameSuffix, doctorId, patientId, appointmentDate)));
    }

    private String adminAccessToken() throws Exception {
        return accessToken("test-admin", "correct-horse-battery", "ADMIN");
    }

    private String accessToken(String username, String password, String expectedRole) throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .header("Authorization", "Bearer stale-session-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"%s","password":"%s"}
                                """.formatted(username, password)))
                .andExpect(status().isOk())
                .andReturn();
        String loginResponse = loginResult.getResponse().getContentAsString();
        assertTrue(loginResponse.contains("\"role\":\"" + expectedRole + "\""));
        Matcher accessTokenMatcher = Pattern.compile("\"accessToken\":\"([^\"]+)\"")
                .matcher(loginResponse);
        assertTrue(accessTokenMatcher.find(), "Login response must contain an access token.");
        return accessTokenMatcher.group(1);
    }

    @Test
    void contextLoads() {
    }
}
