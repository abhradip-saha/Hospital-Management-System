package com.Hospital.Management.System.doclogin.service;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.entity.Patient;
import com.Hospital.Management.System.repository.DoctorRepository;
import com.Hospital.Management.System.repository.PatientRepository;
import java.time.LocalDate;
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

    public AppointmentSchedulingService(
            AppointmentsRepository appointmentRepository,
            DoctorRepository doctorRepository,
            PatientRepository patientRepository) {
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
        this.patientRepository = patientRepository;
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
    public Optional<Appointment> updateByAdmin(UUID id, Appointment updatedAppointment) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        return appointmentRepository.findById(id).map(appointment -> {
            LocalDate previousDate = appointment.getAppointmentDate();
            appointment.setName(updatedAppointment.getName());
            appointment.setAge(updatedAppointment.getAge());
            appointment.setSymptoms(updatedAppointment.getSymptoms());
            appointment.setPhoneNumber(updatedAppointment.getPhoneNumber());
            appointment.setDosageInstructions(updatedAppointment.getDosageInstructions());
            appointment.setUrgency(updatedAppointment.getUrgency());
            appointment.setDoctor(resolveDoctor(updatedAppointment.getDoctorId()));
            appointment.setFees(appointment.getDoctor().getDoctorFee());
            setPatientDetails(appointment, resolvePatient(updatedAppointment.getPatientId()));
            appointment.setAppointmentStatus(updatedAppointment.getAppointmentStatus());
            appointment.setAppointmentDate(updatedAppointment.getAppointmentDate());
            if (!Objects.equals(previousDate, updatedAppointment.getAppointmentDate())) {
                appointment.setAppointmentToken(nextToken(updatedAppointment.getAppointmentDate()));
            }
            return appointmentRepository.saveAndFlush(appointment);
        });
    }

    @Transactional
    public Optional<Appointment> updateByDoctor(UUID id, Appointment updates, UUID doctorId) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        return appointmentRepository.findByIdAndDoctor_Id(id, doctorId).map(appointment -> {
            LocalDate previousDate = appointment.getAppointmentDate();
            appointment.setAppointmentStatus(updates.getAppointmentStatus());
            appointment.setAppointmentDate(updates.getAppointmentDate());
            appointment.setDosageInstructions(updates.getDosageInstructions());
            if (!Objects.equals(previousDate, updates.getAppointmentDate())) {
                appointment.setAppointmentToken(nextToken(updates.getAppointmentDate()));
            }
            return appointmentRepository.saveAndFlush(appointment);
        });
    }

    private Doctor resolveDoctor(UUID doctorId) {
        return doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor not found."));
    }

    private Patient resolvePatient(UUID patientId) {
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
