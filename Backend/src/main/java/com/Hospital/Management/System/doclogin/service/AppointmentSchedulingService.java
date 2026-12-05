package com.Hospital.Management.System.doclogin.service;

import com.Hospital.Management.System.doclogin.entity.Appointment;
import com.Hospital.Management.System.doclogin.repository.AppointmentsRepository;
import com.Hospital.Management.System.entity.Doctor;
import com.Hospital.Management.System.repository.DoctorRepository;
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

    public AppointmentSchedulingService(
            AppointmentsRepository appointmentRepository,
            DoctorRepository doctorRepository) {
        this.appointmentRepository = appointmentRepository;
        this.doctorRepository = doctorRepository;
    }

    @Transactional
    public Appointment create(Appointment appointment) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        appointment.setId(null);
        appointment.setDoctor(resolveDoctor(appointment.getDoctorId()));
        appointment.setAppointmentToken(nextToken(appointment.getAppointmentDate()));
        return appointmentRepository.saveAndFlush(appointment);
    }

    @Transactional
    public Optional<Appointment> update(UUID id, Appointment updatedAppointment) {
        doctorRepository.lockAllForAppointmentTokenAllocation();
        return appointmentRepository.findById(id).map(appointment -> {
            LocalDate previousDate = appointment.getAppointmentDate();
            UUID doctorId = updatedAppointment.getDoctorId();
            appointment.setName(updatedAppointment.getName());
            appointment.setAge(updatedAppointment.getAge());
            appointment.setSymptoms(updatedAppointment.getSymptoms());
            appointment.setPrescription(updatedAppointment.getPrescription());
            appointment.setPhoneNumber(updatedAppointment.getPhoneNumber());
            appointment.setDosageInstructions(updatedAppointment.getDosageInstructions());
            appointment.setFees(updatedAppointment.getFees());
            appointment.setUrgency(updatedAppointment.getUrgency());
            appointment.setDoctor(resolveDoctor(doctorId));
            appointment.setAppointmentDate(updatedAppointment.getAppointmentDate());
            if (!Objects.equals(previousDate, updatedAppointment.getAppointmentDate())) {
                appointment.setAppointmentToken(nextToken(updatedAppointment.getAppointmentDate()));
            }
            return appointmentRepository.saveAndFlush(appointment);
        });
    }

    private Doctor resolveDoctor(UUID doctorId) {
        return doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctor not found."));
    }

    private int nextToken(LocalDate appointmentDate) {
        Appointment lastAppointment = appointmentRepository
                .findFirstByAppointmentDateOrderByAppointmentTokenDesc(appointmentDate);
        return lastAppointment == null ? 1 : Math.addExact(lastAppointment.getAppointmentToken(), 1);
    }
}
