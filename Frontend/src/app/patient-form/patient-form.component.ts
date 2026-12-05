import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Patient } from '../class/patient.class';
import { navigateWithHandling } from '../navigation';
import { PatientService } from '../service/patient.service';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';
import { AuthService } from '../service/auth.service';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { phoneCountryOptions } from '../service/phone-country-options';

@Component({
  selector: 'app-patient-form',
  standalone: false,
  templateUrl: './patient-form.component.html',
  styleUrl: './patient-form.component.css',
})
export class PatientFormComponent {
  patient: Patient = new Patient();
  errorMessage: string | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  saveCompleted = false;
  patientLoaded = false;
  returnRoute: '/admin' | '/doctor' = '/admin';
  phoneCountry: CountryCode = 'IN';
  phoneNumberError: string | null = null;
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });
  readonly phoneCountries = phoneCountryOptions;
  private patientId: string | null = null;

  constructor(
    private patientService: PatientService,
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('returnTo') === '/doctor') {
      this.returnRoute = '/doctor';
    }

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    this.isEditMode = true;
    this.patientId = idParam;
    const navigationPatient: unknown = window.history.state?.patient;
    if (this.isPatientForId(navigationPatient, idParam)) {
      this.patient = navigationPatient;
      this.patientLoaded = true;
      this.setPhoneCountryFromNumber(navigationPatient.phoneNumber);
      return;
    }

    this.loadPatient(idParam);
  }

  retryLoadPatient(): void {
    if (this.patientId === null) {
      this.errorMessage = 'A patient ID is required to load this patient.';
      return;
    }

    this.loadPatient(this.patientId);
  }

  private loadPatient(id: string): void {
    this.errorMessage = null;
    this.patientLoaded = false;
    this.isLoading = true;
    this.patientService.getPatientById(id).subscribe({
      next: (patient) => {
        this.patient = patient;
        this.setPhoneCountryFromNumber(patient.phoneNumber);
        this.patientLoaded = true;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load patient:', error);
        this.errorMessage = this.getLoadErrorMessage(error);
        this.isLoading = false;
      },
    });
  }

  private isPatientForId(value: unknown, id: string): value is Patient {
    return (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      value.id === id &&
      'name' in value &&
      typeof value.name === 'string' &&
      'age' in value &&
      (typeof value.age === 'number' || value.age === null) &&
      'blood' in value &&
      typeof value.blood === 'string' &&
      'email' in value &&
      (typeof value.email === 'string' || value.email === null) &&
      'phoneNumber' in value &&
      typeof value.phoneNumber === 'string' &&
      'username' in value &&
      typeof value.username === 'string' &&
      'prescription' in value &&
      typeof value.prescription === 'string'
    );
  }

  onPhoneNumberChange(value: string): void {
    this.patient.phoneNumber = value;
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
    const parsed = parsePhoneNumberFromString(this.patient.phoneNumber, this.phoneCountry);
    if (!parsed?.isValid() || parsed.country !== this.phoneCountry) {
      this.phoneNumberError = `Enter a valid phone number for ${this.countryNames.of(this.phoneCountry) ?? this.phoneCountry}.`;
      this.errorMessage = this.phoneNumberError;
      return false;
    }

    this.patient.phoneNumber = parsed.number;
    this.phoneNumberError = null;
    return true;
  }

  savePatient(): void {
    if (this.isSaving || this.saveCompleted) {
      return;
    }

    this.errorMessage = null;
    if (!this.normalizePhoneNumber()) {
      return;
    }
    this.isSaving = true;
    if (this.isEditMode) {
      if (this.patientId === null) {
        this.errorMessage = 'A patient ID is required to update this patient.';
        this.isSaving = false;
        return;
      }

      this.patientService.updatePatient(this.patientId, this.patient).subscribe({
        next: (patient) => this.handleSaveSuccess('update', patient),
        error: (error: unknown) => this.handleUpdateError(error),
      });
      return;
    }

    this.patientService.createPatient(this.patient).subscribe({
      next: (patient) => this.handleSaveSuccess('create', patient),
      error: (error: unknown) => this.handleCreateError(error),
    });
  }

  private handleSaveSuccess(action: 'create' | 'update', patient: Patient): void {
    console.log(action === 'create' ? 'Patient created:' : 'Patient updated:', patient);
    this.isSaving = false;
    this.saveCompleted = true;
    this.errorMessage = null;
    this.goToPatientList();
  }

  private handleCreateError(error: unknown): void {
    console.error('Failed to create patient:', error);
    const status = error instanceof HttpErrorResponse ? error.status : null;
    switch (status) {
      case 0:
        this.errorMessage = 'Could not reach the server while creating the patient. Check your connection and try again.';
        break;
      case 400:
        this.errorMessage = getValidationErrorMessage(error)
          ?? 'Patient details were rejected. Check the entered values and try again.';
        break;
      case 401:
        this.errorMessage = 'Sign in before creating a patient.';
        break;
      case 403:
        this.errorMessage = 'You do not have permission to create a patient.';
        break;
      case 404:
        this.errorMessage = 'The patient creation endpoint was not found.';
        break;
      case 409:
        this.errorMessage = getServerErrorMessage(error)
          ?? 'The patient could not be created because of a data conflict.';
        break;
      default:
        this.errorMessage = status !== null && status >= 500
          ? 'The server could not create the patient. Please try again later.'
          : 'Unable to create the patient. Please try again.';
    }
    this.isSaving = false;
  }

  private handleUpdateError(error: unknown): void {
    console.error('Failed to update patient:', error);
    const status = error instanceof HttpErrorResponse ? error.status : null;
    switch (status) {
      case 0:
        this.errorMessage = 'Could not reach the server while updating the patient. Check your connection and try again.';
        break;
      case 400:
        this.errorMessage = getValidationErrorMessage(error)
          ?? 'The patient update request was rejected. Check the ID and entered values.';
        break;
      case 401:
        this.errorMessage = 'Sign in before updating a patient.';
        break;
      case 403:
        this.errorMessage = 'You do not have permission to update this patient.';
        break;
      case 404:
        this.errorMessage = 'Patient not found.';
        break;
      case 409:
        this.errorMessage = getServerErrorMessage(error)
          ?? 'The patient could not be updated because of a data conflict.';
        break;
      default:
        this.errorMessage = status !== null && status >= 500
          ? 'The server could not update the patient. Please try again later.'
          : 'Unable to update the patient. Please try again.';
    }
    this.isSaving = false;
  }

  private getLoadErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Unable to load the patient. Please try again.';
    }

    switch (error.status) {
      case 0:
        return 'Could not reach the server while loading the patient. Check your connection and try again.';
      case 400:
        return 'Invalid patient ID.';
      case 401:
        return 'Sign in before loading this patient.';
      case 403:
        return 'You do not have permission to view this patient.';
      case 404:
        return 'Patient not found.';
      default:
        return error.status >= 500
          ? 'The server could not load the patient. Please try again later.'
          : 'Unable to load the patient. Please try again.';
    }
  }

  goToPatientList(): void {
    this.errorMessage = null;
    navigateWithHandling(this.router, [this.returnRoute], (reason, error) => {
      if (reason === 'cancelled') {
        this.errorMessage = 'Patient saved, but navigation back to the dashboard was cancelled.';
        return;
      }

      console.error('Failed to navigate after saving patient:', error);
      this.errorMessage = 'Patient saved, but could not navigate back to the dashboard.';
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
