package com.Hospital.Management.System.doclogin.service;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import com.Hospital.Management.System.validation.PatchSupport;
import com.fasterxml.jackson.databind.JsonNode;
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
                UUID patientId = patchSupport.readValue(patch.get("patientId"), UUID.class);
                setPatientDetails(appointment, resolvePatient(patientId));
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

    private Doctor resolveDoctor(UUID doctorId) {
        if (doctorId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor ID is required.");
        }
        return doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor not found."));
    }

    private Patient resolvePatient(UUID patientId) {
        if (patientId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient ID is required.");
        }
        return patientRepository.findById(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient not found."));
    }

    private void setPatientDetails(Appointment appointment, Patient patient) {
        appointment.setPatient(patient);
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
