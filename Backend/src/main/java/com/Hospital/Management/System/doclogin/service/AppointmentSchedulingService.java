package com.Hospital.Management.System.doclogin.service;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.validation.PatchSupport;
import tools.jackson.databind.JsonNode;
import java.time.LocalDate;
import java.util.Set;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AppointmentSchedulingService {
    private final AppointmentsRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final PatchSupport patchSupport;

    public AppointmentSchedulingService(
            AppointmentsRepository appointmentRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository,
            PatchSupport patchSupport) {
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
        this.patchSupport = patchSupport;
    }

    @Transactional
    public Appointment create(Appointment appointment) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        appointment.setId(null);
        Doctor doctor = resolveDoctor(appointment.getDoctorId());
        appointment.setDoctor(doctor);
        appointment.setFees(doctor.getDoctorFee());
        setPatientDetails(appointment, resolvePatient(appointment.getPatientId()));
        if (appointment.getAppointmentStatus() == null) {
            appointment.setAppointmentStatus("scheduled");
        }
        appointment.setAppointmentToken(nextToken(appointment.getAppointmentDate()));
        return appointmentRepository.saveAndFlush(appointment);
    }

    @Transactional
    public Appointment createForPatient(
            UUID doctorId,
            String name,
            Integer age,
            String blood,
            String phoneNumber,
            String symptoms,
            String urgency,
            LocalDate appointmentDate,
            String username) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        Patient patient = patientRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "No patient profile is linked to this account."));
        Appointment appointment = new Appointment();
        appointment.setDoctor(resolveDoctor(doctorId));
        appointment.setPatientId(patient.getName());
        appointment.setPatientUsername(patient.getUsername());
        appointment.setName(name.trim());
        appointment.setAge(age);
        appointment.setBlood(blood);
        appointment.setPhoneNumber(phoneNumber);
        appointment.setDosageInstructions("");
        appointment.setDoctorId(doctorId);
        appointment.setFees(appointment.getDoctor().getDoctorFee());
        appointment.setSymptoms(symptoms);
        appointment.setUrgency(urgency);
        appointment.setAppointmentDate(appointmentDate);
        appointment.setAppointmentStatus("pending");
        appointment.setAppointmentToken(nextToken(appointmentDate));
        patchSupport.validate(appointment);
        return appointmentRepository.saveAndFlush(appointment);
    }

    @Transactional
    public Optional<Appointment> updateByAdmin(UUID id, JsonNode patch) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        return appointmentRepository.findById(id).map(appointment -> {
            patchSupport.validatePatchFields(patch, Set.of(
                    "symptoms", "dosageInstructions", "urgency", "appointmentStatus",
                    "appointmentDate", "doctorId", "patientId"));
            LocalDate previousDate = appointment.getAppointmentDate();
            if (patch.has("symptoms")) {
                appointment.setSymptoms(patchSupport.readValue(patch.get("symptoms"), String.class));
            }
            if (patch.has("dosageInstructions")) {
                appointment.setDosageInstructions(
                        patchSupport.readValue(patch.get("dosageInstructions"), String.class));
            }
            if (patch.has("urgency")) {
                appointment.setUrgency(patchSupport.readValue(patch.get("urgency"), String.class));
            }
            if (patch.has("appointmentStatus")) {
                appointment.setAppointmentStatus(
                        patchSupport.readValue(patch.get("appointmentStatus"), String.class));
            }
            if (patch.has("appointmentDate")) {
                appointment.setAppointmentDate(
                        patchSupport.readValue(patch.get("appointmentDate"), LocalDate.class));
            }
            if (patch.has("doctorId")) {
                UUID doctorId = patchSupport.readValue(patch.get("doctorId"), UUID.class);
                appointment.setDoctor(resolveDoctor(doctorId));
                appointment.setFees(appointment.getDoctor().getDoctorFee());
            }
            if (patch.has("patientId")) {
                String patientId = patchSupport.readValue(patch.get("patientId"), String.class);
                Optional<UUID> patientProfileId = parsePatientProfileId(patientId);
                if (patientProfileId.isEmpty()) {
                    appointment.setPatientId(patientId);
                    appointment.setName(patientId);
                } else {
                    setPatientDetails(appointment, resolvePatient(patientProfileId.get().toString()));
                }
            }
            patchSupport.validate(appointment);
            if (!Objects.equals(previousDate, appointment.getAppointmentDate())) {
                appointment.setAppointmentToken(nextToken(appointment.getAppointmentDate()));
            }
            return appointmentRepository.saveAndFlush(appointment);
        });
    }

    @Transactional
    public Optional<Appointment> updateByDoctor(UUID id, JsonNode patch, UUID doctorId) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        return appointmentRepository.findByIdAndDoctor_Id(id, doctorId).map(appointment -> {
            patchSupport.validatePatchFields(patch, Set.of(
                    "appointmentStatus", "appointmentDate", "dosageInstructions"));
            LocalDate previousDate = appointment.getAppointmentDate();
            if (patch.has("appointmentStatus")) {
                appointment.setAppointmentStatus(
                        patchSupport.readValue(patch.get("appointmentStatus"), String.class));
            }
            if (patch.has("appointmentDate")) {
                appointment.setAppointmentDate(
                        patchSupport.readValue(patch.get("appointmentDate"), LocalDate.class));
            }
            if (patch.has("dosageInstructions")) {
                appointment.setDosageInstructions(
                        patchSupport.readValue(patch.get("dosageInstructions"), String.class));
            }
            patchSupport.validate(appointment);
            if (!Objects.equals(previousDate, appointment.getAppointmentDate())) {
                appointment.setAppointmentToken(nextToken(appointment.getAppointmentDate()));
            }
            return appointmentRepository.saveAndFlush(appointment);
        });
    }

    @Transactional
    public Optional<Appointment> updateByPatient(UUID id, JsonNode patch, String username) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        return appointmentRepository.findByIdAndPatientUsername(id, username).map(appointment -> {
            patchSupport.validatePatchFields(patch, Set.of(
                    "symptoms", "urgency", "appointmentDate"));
            LocalDate previousDate = appointment.getAppointmentDate();
            if (patch.has("symptoms")) {
                appointment.setSymptoms(patchSupport.readValue(patch.get("symptoms"), String.class));
            }
            if (patch.has("urgency")) {
                appointment.setUrgency(patchSupport.readValue(patch.get("urgency"), String.class));
            }
            if (patch.has("appointmentDate")) {
                appointment.setAppointmentDate(
                        patchSupport.readValue(patch.get("appointmentDate"), LocalDate.class));
            }
            patchSupport.validate(appointment);
            if (!Objects.equals(previousDate, appointment.getAppointmentDate())) {
                appointment.setAppointmentToken(nextToken(appointment.getAppointmentDate()));
            }
            return appointmentRepository.saveAndFlush(appointment);
        });
    }

    private Doctor resolveDoctor(UUID doctorId) {
        if (doctorId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor ID is required.");
        }
        return doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor not found."));
    }

    private Patient resolvePatient(String patientId) {
        if (patientId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID is required.");
        }
        UUID parsedPatientId;
        try {
            parsedPatientId = UUID.fromString(patientId);
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID is invalid.", exception);
        }
        return patientRepository.findById(parsedPatientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient not found."));
    }

    private Optional<UUID> parsePatientProfileId(String patientId) {
        try {
            return Optional.of(UUID.fromString(patientId));
        } catch (IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    private void setPatientDetails(Appointment appointment, Patient patient) {
        appointment.setPatientId(patient.getName());
        appointment.setPatientUsername(patient.getUsername());
        appointment.setName(patient.getName());
        appointment.setAge(patient.getAge());
        appointment.setPhoneNumber(patient.getPhoneNumber());
    }

    private int nextToken(LocalDate appointmentDate) {
        Appointment lastAppointment = appointmentRepository
                .findFirstByAppointmentDateOrderByAppointmentTokenDesc(appointmentDate);
        return lastAppointment == null ? 1 : Math.addExact(lastAppointment.getAppointmentToken(), 1);
    }
}
