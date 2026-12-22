package com.Hospital.Management.System.security;

import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.entity.UserAccount;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.repository.UserAccountRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

@Service
public class DatabaseUserDetailsService implements UserDetailsService {
    private final UserAccountRepository userAccountRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;

    public DatabaseUserDetailsService(
            UserAccountRepository userAccountRepository,
            PatientRepository patientRepository,
            DoctorRepository doctorRepository) {
        this.userAccountRepository = userAccountRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        String normalizedIdentifier = identifier.trim().toLowerCase(Locale.ROOT);
        UserAccount account = userAccountRepository.findByUsername(normalizedIdentifier)
                .orElseGet(() -> findAccountByEmail(normalizedIdentifier));
        return User.withUsername(account.getUsername())
                .password(account.getPasswordHash())
                .roles(account.getRole().name())
                .build();
    }

    private UserAccount findAccountByEmail(String email) {
        List<UserAccount> matches = new ArrayList<>();
        for (Patient patient : patientRepository.findAllByEmailIgnoreCase(email)) {
            userAccountRepository.findByUsername(patient.getUsername())
                    .filter(account -> account.getRole() == UserRole.PATIENT)
                    .ifPresent(matches::add);
        }
        for (Doctor doctor : doctorRepository.findAllByEmailIgnoreCase(email)) {
            UserAccount account = doctor.getUserAccount();
            if (account.getRole() == UserRole.DOCTOR) {
                matches.add(account);
            }
        }

        if (matches.size() == 1) {
            return matches.get(0);
        }
        throw new UsernameNotFoundException("Invalid username or password.");
    }
}
