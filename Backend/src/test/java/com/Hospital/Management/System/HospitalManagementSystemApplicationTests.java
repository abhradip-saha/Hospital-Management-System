package com.Hospital.Management.System;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.Hospital.Management.System.doclogin.entity.Medicine;
import com.Hospital.Management.System.doclogin.repository.MedicineRepository;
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
    void medicineNamesMustBeUniqueIgnoringCaseOnCreateAndUpdate() throws Exception {
        medicineRepository.deleteAll();
        String token = adminAccessToken();

        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Paracetamol","stock":20}
                                """))
                .andExpect(status().isOk());

        MvcResult duplicateCreate = mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":" paracetamol ","stock":10}
                                """))
                .andExpect(status().isConflict())
                .andReturn();
        assertTrue(duplicateCreate.getResponse().getContentAsString()
                .contains("\"message\":\"Medicine name is not unique.\""));

        mockMvc.perform(post("/api/medicines/insert")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"Ibuprofen","stock":5}
                                """))
                .andExpect(status().isOk());
        Medicine ibuprofen = medicineRepository.findAll().stream()
                .filter(medicine -> medicine.getDrugName().equals("Ibuprofen"))
                .findFirst()
                .orElseThrow();

        mockMvc.perform(put("/api/medicines/{id}", ibuprofen.getId())
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"drugName":"PARACETAMOL","stock":5}
                                """))
                .andExpect(status().isConflict());
    }

    private String adminAccessToken() throws Exception {
        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"username":"test-admin","password":"correct-horse-battery"}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String loginResponse = loginResult.getResponse().getContentAsString();
        assertTrue(loginResponse.contains("\"role\":\"ADMIN\""));
        Matcher accessTokenMatcher = Pattern.compile("\"accessToken\":\"([^\"]+)\"")
                .matcher(loginResponse);
        assertTrue(accessTokenMatcher.find(), "Login response must contain an access token.");
        return accessTokenMatcher.group(1);
    }

    @Test
    void contextLoads() {
    }
}
