import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AppointmentClass } from '../class/appointment.class';
import { navigateWithHandling } from '../navigation';
import { AppointmentService } from '../service/appointment.service';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryEntry, DoctorDirectoryService } from '../service/doctor-directory.service';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';
import { AuthSessionService } from '../service/auth-session.service';

function localDateString(): string {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-create-appointmment.component',
  standalone: false,
  templateUrl: './create-appointmment.component.html',
  styleUrl: './create-appointmment.component.css',
})
export class CreateAppointmmentComponent {
  appointment: AppointmentClass = new AppointmentClass();
  errorMessage: string | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  saveCompleted = false;
  appointmentLoaded = false;
  doctors: DoctorDirectoryEntry[] = [];
  doctorLoadError: string | null = null;
  isLoadingDoctors = false;
  patients: Patient[] = [];
  patientLoadError: string | null = null;
  isLoadingPatients = false;
  readonly minAppointmentDate = localDateString();
  private appointmentId: string | null = null;

  constructor(
    private appointmentService: AppointmentService,
    private doctorDirectoryService: DoctorDirectoryService,
    private patientService: PatientService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private authSession: AuthSessionService,
  ) {}

  get isAdmin(): boolean {
    return this.authSession.getRole() === 'ADMIN';
  }

  get isPatient(): boolean {
    return this.authSession.getRole() === 'PATIENT';
  }

  loadDoctors(): void {
    this.isLoadingDoctors = true;
    this.doctorLoadError = null;
    this.doctorDirectoryService.getDoctors().subscribe({
      next: (doctors) => {
        this.doctors = doctors;
        this.isLoadingDoctors = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load doctor directory:', error);
        this.doctorLoadError = 'Unable to load doctors. Retry to select a doctor.';
        this.isLoadingDoctors = false;
      },
    });
  }

  loadPatients(): void {
    this.isLoadingPatients = true;
    this.patientLoadError = null;
    this.patientService.getPatientList().subscribe({
      next: (patients) => {
        this.patients = patients;
        this.syncPatientSelection();
        this.isLoadingPatients = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load patient directory:', error);
        this.patientLoadError = 'Unable to load patients. Retry to select a patient.';
        this.isLoadingPatients = false;
      },
    });
  }

  onPatientChange(patientId: string): void {
    const patient = this.patients.find((candidate) => candidate.id === patientId);
    if (patient === undefined) {
      return;
    }

    this.appointment.patientId = patientId;
    this.appointment.patientName = patient.name;
    this.appointment.name = patient.name;
    this.appointment.age = patient.age;
    this.appointment.phoneNumber = patient.phoneNumber;
  }

  onDoctorChange(doctorId: string): void {
    const doctor = this.doctors.find((candidate) => candidate.id === doctorId);
    if (doctor === undefined) {
      return;
    }

    this.appointment.doctorId = doctorId;
    this.appointment.doctorName = `Dr. ${doctor.firstName} ${doctor.lastName}`;
    this.appointment.fees = doctor.doctorFee;
  }

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (this.isAdmin) {
      this.loadDoctors();
      this.loadPatients();
    }
    if (idParam === null) {
      return;
    }

    this.isEditMode = true;
    this.appointmentId = idParam;
    const navigationAppointment: unknown = window.history.state?.appointment;
    if (!this.isPatient && this.isAppointmentForId(navigationAppointment, idParam)) {
      this.appointment = navigationAppointment;
      this.appointmentLoaded = true;
      return;
    }

    this.loadAppointment(idParam);
  }

  retryLoadAppointment(): void {
    if (this.appointmentId === null) {
      this.errorMessage = 'An appointment ID is required to load this appointment.';
      return;
    }

    this.loadAppointment(this.appointmentId);
  }

  private loadAppointment(id: string): void {
    this.errorMessage = null;
    this.appointmentLoaded = false;
    this.isLoading = true;
    this.appointmentService.getAppointmentById(id).subscribe({
      next: (appointment) => {
        this.appointment = appointment;
        this.syncPatientSelection();
        this.appointmentLoaded = true;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load appointment:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 404
          ? 'Appointment not found.'
          : status === 400
            ? 'Invalid appointment ID.'
            : 'Unable to load the appointment. Please try again.';
        this.isLoading = false;
      },
    });
  }

  private isAppointmentForId(value: unknown, id: string): value is AppointmentClass {
    return (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      value.id === id &&
      'name' in value &&
      typeof value.name === 'string' &&
      'age' in value &&
      (typeof value.age === 'number' || value.age === null) &&
      'symptoms' in value &&
      typeof value.symptoms === 'string' &&
      'phoneNumber' in value &&
      typeof value.phoneNumber === 'string' &&
      'dosageInstructions' in value &&
      typeof value.dosageInstructions === 'string' &&
      'fees' in value &&
      (typeof value.fees === 'number' || value.fees === null) &&
      'urgency' in value &&
      typeof value.urgency === 'string' &&
      'doctorId' in value &&
      typeof value.doctorId === 'string' &&
      'doctorName' in value &&
      typeof value.doctorName === 'string' &&
      'patientId' in value &&
      typeof value.patientId === 'string' &&
      'patientName' in value &&
      typeof value.patientName === 'string' &&
      'appointmentDate' in value &&
      typeof value.appointmentDate === 'string' &&
      'appointmentToken' in value &&
      (typeof value.appointmentToken === 'number' || value.appointmentToken === null) &&
      'appointmentStatus' in value &&
      typeof value.appointmentStatus === 'string'
    );
  }

  private syncPatientSelection(): void {
    if (!this.isAdmin || !this.isEditMode || !this.appointment.patientUsername) {
      return;
    }

    const patient = this.patients.find(
      (candidate) => candidate.username === this.appointment.patientUsername,
    );
    if (patient?.id) {
      this.appointment.patientId = patient.id;
    }
  }

  saveAppointment(): void {
    if (this.isSaving || this.saveCompleted) {
      return;
    }

    this.errorMessage = null;
    this.isSaving = true;

    if (this.isEditMode) {
      if (this.appointmentId === null) {
        this.errorMessage = 'An appointment ID is required to update this appointment.';
        this.isSaving = false;
        return;
      }

      const updates = this.isAdmin
        ? {
            symptoms: this.appointment.symptoms,
            dosageInstructions: this.appointment.dosageInstructions,
            urgency: this.appointment.urgency,
            doctorId: this.appointment.doctorId,
            patientId: this.appointment.patientId,
            appointmentStatus: this.appointment.appointmentStatus,
            appointmentDate: this.appointment.appointmentDate,
          }
        : this.isPatient
          ? {
              symptoms: this.appointment.symptoms,
              urgency: this.appointment.urgency,
              appointmentDate: this.appointment.appointmentDate,
            }
        : {
            dosageInstructions: this.appointment.dosageInstructions,
            appointmentStatus: this.appointment.appointmentStatus,
            appointmentDate: this.appointment.appointmentDate,
          };
      this.appointmentService.updateAppointment(this.appointmentId, updates).subscribe({
        next: (appointment) => this.handleSaveSuccess('update', appointment),
        error: (error: unknown) => this.handleSaveError(error, 'update'),
      });
      return;
    }

    this.appointmentService.createAppointment(this.appointment).subscribe({
      next: (appointment) => this.handleSaveSuccess('create', appointment),
      error: (error: unknown) => this.handleSaveError(error, 'create'),
    });
  }

  private handleSaveSuccess(action: 'create' | 'update', appointment: AppointmentClass): void {
    console.log(action === 'create' ? 'Appointment created:' : 'Appointment updated:', appointment);
    this.isSaving = false;
    this.saveCompleted = true;
    this.errorMessage = null;
    this.goToAppointment();
  }

  private handleSaveError(error: unknown, action: 'create' | 'update'): void {
    console.error(`Failed to ${action} appointment:`, error);
    const status = error instanceof HttpErrorResponse ? error.status : null;
    this.errorMessage = (status === 400 ? getValidationErrorMessage(error) : null)
      ?? (status === 404
      ? action === 'update'
        ? 'Appointment not found.'
        : 'The appointment creation endpoint was not found.'
      : status === 409
        ? getServerErrorMessage(error)
          ?? `The appointment could not be ${action === 'update' ? 'updated' : 'created'} because of a data conflict.`
      : status === 400
        ? action === 'update'
          ? 'The appointment update request was rejected. Check the ID and entered values.'
          : 'Appointment details were rejected. Check the entered values and try again.'
        : status === 0
          ? `Could not reach the server while trying to ${action} the appointment. Check your connection and try again.`
          : status !== null && status >= 500
            ? `The server could not ${action} the appointment. Please try again later.`
            : `Unable to ${action} the appointment. Please try again.`);
    this.isSaving = false;
  }

  onSubmit(): void {
    this.saveAppointment();
  }

  goToAppointment(): void {
    this.errorMessage = null;
    navigateWithHandling(this.router, ['/appointmentlist'], (reason, error) => {
      if (reason === 'cancelled') {
        this.errorMessage = 'Appointment saved, but navigation to the appointment list was cancelled.';
        return;
      }

      console.error('Failed to navigate after saving appointment:', error);
      this.errorMessage = 'Appointment saved, but could not navigate to the appointment list.';
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
