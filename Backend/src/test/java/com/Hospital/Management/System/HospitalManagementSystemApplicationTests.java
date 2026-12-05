package com.Hospital.Management.System;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.Hospital.Management.System.repository.UserAccountRepository;
import com.Hospital.Management.System.security.JwtTokenService;
import com.Hospital.Management.System.security.UserRole;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class HospitalManagementSystemApplicationTests {
	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private UserAccountRepository userAccountRepository;

	@Autowired
	private JwtTokenService jwtTokenService;

    @Test
    void duplicateDoctorUsernameReturnsConflictForAdmin() throws Exception {
	    String token = jwtTokenService.createToken(
	            userAccountRepository.findByUsername("test-admin")
	                    .orElseThrow(() -> new IllegalStateException("Test admin account was not bootstrapped.")))
	            .accessToken();
        String request = """
                {
                  "firstName":"Ada",
                  "lastName":"Lovelace",
                  "age":36,
                  "specialization":"Cardiology",
                  "email":"ada@example.com",
                  "phoneNumber":"+14155552671",
                  "username":"doctor-one",
                  "password":"Abcd1234"
                }
                """;

        org.junit.jupiter.api.Assertions.assertEquals(
                UserRole.ADMIN,
                userAccountRepository.findByUsername("test-admin").orElseThrow().getRole());

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isConflict());

        mockMvc.perform(post("/api/admin/doctors")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(request.replace("doctor-one", "doctor-two").replace("Abcd1234", "Abcd123")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void contextLoads() {
    }

}
