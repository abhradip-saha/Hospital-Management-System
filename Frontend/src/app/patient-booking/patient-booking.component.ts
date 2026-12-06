import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AppointmentClass } from '../class/appointment.class';
import { Patient } from '../class/patient.class';
import { navigateWithHandling } from '../navigation';
import { AppointmentService } from '../service/appointment.service';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryEntry, DoctorDirectoryService } from '../service/doctor-directory.service';
import { PatientService } from '../service/patient.service';

function localDateString(): string {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-patient-booking',
  standalone: false,
  templateUrl: './patient-booking.component.html',
})
export class PatientBookingComponent implements OnInit {
  profile: Patient | null = null;
  doctors: DoctorDirectoryEntry[] = [];
  patientName = '';
  patientAge: number | null = null;
  patientPhoneNumber = '';
  blood = '';
  doctorId = '';
  symptoms = '';
  urgency = '';
  appointmentDate = localDateString();
  readonly minAppointmentDate = localDateString();
  appointment: AppointmentClass | null = null;
  loadError = '';
  errorMessage = '';
  isLoading = false;
  isSubmitting = false;

  constructor(
    private readonly patientService: PatientService,
    private readonly doctorDirectoryService: DoctorDirectoryService,
    private readonly appointmentService: AppointmentService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  get selectedDoctor(): DoctorDirectoryEntry | undefined {
    return this.doctors.find((doctor) => doctor.id === this.doctorId);
  }

  ngOnInit(): void {
    this.loadFormData();
  }

  loadFormData(): void {
    this.isLoading = true;
    this.loadError = '';
    let remaining = 2;
    const completeLoad = (): void => {
      remaining -= 1;
      this.isLoading = remaining > 0;
    };

    this.patientService.getMyProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.patientName = profile.name;
        this.patientAge = profile.age;
        this.patientPhoneNumber = profile.phoneNumber;
        completeLoad();
      },
      error: (error: unknown) => {
        console.error('Failed to load patient profile for booking:', error);
        this.loadError = 'Unable to load your patient profile. Retry before booking.';
        completeLoad();
      },
    });
    this.doctorDirectoryService.getDoctors().subscribe({
      next: (doctors) => {
        this.doctors = doctors;
        completeLoad();
      },
      error: (error: unknown) => {
        console.error('Failed to load doctors for booking:', error);
        this.loadError = 'Unable to load doctors. Retry before booking.';
        completeLoad();
      },
    });
  }

  bookAppointment(): void {
    if (this.isSubmitting || this.appointment !== null || this.profile === null || this.selectedDoctor === undefined) {
      return;
    }

    this.errorMessage = '';
    if (
      this.patientName.trim() === '' ||
      this.patientAge === null ||
      this.patientPhoneNumber.trim() === '' ||
      this.blood === ''
    ) {
      this.errorMessage = 'Complete the patient details before booking.';
      return;
    }

    this.isSubmitting = true;
    this.appointmentService.bookAppointment({
      doctorId: this.doctorId,
      name: this.patientName.trim(),
      age: this.patientAge,
      blood: this.blood,
      phoneNumber: this.patientPhoneNumber.trim(),
      symptoms: this.symptoms.trim(),
      urgency: this.urgency,
      appointmentDate: this.appointmentDate,
    }).subscribe({
      next: (appointment) => {
        this.appointment = appointment;
        this.isSubmitting = false;
      },
      error: (error: unknown) => {
        console.error('Failed to submit patient appointment:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 400
          ? 'The booking details were rejected. Check your selections and try again.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : 'Unable to submit your appointment request. Please try again.';
        this.isSubmitting = false;
      },
    });
  }

  viewAppointments(): void {
    navigateWithHandling(this.router, ['/appointmentlist'], (reason, error) => {
      if (reason === 'error') {
        console.error('Failed to open patient appointments:', error);
      }
      this.errorMessage = reason === 'cancelled'
        ? 'Opening your appointments was cancelled.'
        : 'Unable to open your appointments. Please try again.';
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/patient-login']);
  }
}
