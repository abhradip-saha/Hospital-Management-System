import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AppointmentClass } from '../class/appointment.class';
import { navigateWithHandling } from '../navigation';
import { AppointmentService } from '../service/appointment.service';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import {
  CountryCode,
  parsePhoneNumberFromString,
} from 'libphonenumber-js';
import { phoneCountryOptions } from '../service/phone-country-options';
import { DoctorDirectoryEntry, DoctorDirectoryService } from '../service/doctor-directory.service';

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
  phoneCountry: CountryCode = 'IN';
  phoneNumberError: string | null = null;
  doctors: DoctorDirectoryEntry[] = [];
  doctorLoadError: string | null = null;
  isLoadingDoctors = false;
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
  readonly phoneCountries = phoneCountryOptions;
  private appointmentId: string | null = null;

  constructor(
    private appointmentService: AppointmentService,
    private doctorDirectoryService: DoctorDirectoryService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
  ) {}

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

  ngOnInit(): void {
    this.loadDoctors();
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    this.isEditMode = true;
    this.appointmentId = idParam;
    const navigationAppointment: unknown = window.history.state?.appointment;
    if (this.isAppointmentForId(navigationAppointment, idParam)) {
      this.appointment = navigationAppointment;
      this.appointmentLoaded = true;
      this.setPhoneCountryFromNumber(navigationAppointment.phoneNumber);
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
        this.setPhoneCountryFromNumber(appointment.phoneNumber);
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
      'prescription' in value &&
      typeof value.prescription === 'string' &&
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
      'appointmentDate' in value &&
      typeof value.appointmentDate === 'string' &&
      'appointmentToken' in value &&
      (typeof value.appointmentToken === 'number' || value.appointmentToken === null)
    );
  }

  onPhoneNumberChange(value: string): void {
    this.appointment.phoneNumber = value;
    this.phoneNumberError = null;
  }

  onPhoneCountryChange(value: CountryCode): void {
    this.phoneCountry = value;
    this.phoneNumberError = null;
  }

  private setPhoneCountryFromNumber(value: string): void {
    const parsed = parsePhoneNumberFromString(value);
    if (parsed?.country !== undefined) {
      this.phoneCountry = parsed.country;
    }
  }

  private normalizePhoneNumber(): boolean {
    const parsed = parsePhoneNumberFromString(this.appointment.phoneNumber, this.phoneCountry);
    if (!parsed?.isValid() || parsed.country !== this.phoneCountry) {
      this.phoneNumberError = `Enter a valid phone number for ${this.countryNames.of(this.phoneCountry) ?? this.phoneCountry}.`;
      this.errorMessage = this.phoneNumberError;
      return false;
    }

    this.appointment.phoneNumber = parsed.number;
    this.phoneNumberError = null;
    return true;
  }

  saveAppointment(): void {
    if (this.isSaving || this.saveCompleted) {
      return;
    }

    this.errorMessage = null;
    if (!this.normalizePhoneNumber()) {
      return;
    }
    this.isSaving = true;

    if (this.isEditMode) {
      if (this.appointmentId === null) {
        this.errorMessage = 'An appointment ID is required to update this appointment.';
        this.isSaving = false;
        return;
      }

      this.appointmentService.updateAppointment(this.appointmentId, this.appointment).subscribe({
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
