import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { AuthService } from '../service/auth.service';
import {
  AdminDoctorService,
  CreateDoctorRequest,
  DoctorProfile,
  UpdateDoctorRequest,
} from '../service/admin-doctor.service';
import { phoneCountryOptions, PhoneCountryOption } from '../service/phone-country-options';
import { navigateWithHandling } from '../navigation';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';

@Component({
  selector: 'app-admin-doctors',
  standalone: false,
  templateUrl: './admin-doctors.component.html',
})
export class AdminDoctorsComponent implements OnInit {
  isEditMode = false;
  doctorId: string | null = null;
  readonly isLoading = signal(false);
  readonly doctorLoaded = signal(false);
  firstName = '';
  lastName = '';
  age: number | null = null;
  specialization = '';
  email = '';
  doctorFee: number | null = 0;
  phoneCountry: CountryCode = 'IN';
  phoneNumber = '';
  phoneNumberError: string | null = null;
  username = '';
  password = '';
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly passwordVisible = signal(false);
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

  constructor(
    private readonly doctorService: AdminDoctorService,
    private readonly authService: AuthService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    const doctorId = this.route.snapshot.paramMap.get('id');
    if (doctorId === null) {
      return;
    }

    this.isEditMode = true;
    this.doctorId = doctorId;
    this.isLoading.set(true);
    this.doctorService.getDoctor(doctorId).pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: (doctor) => {
        this.setDoctor(doctor);
        this.doctorLoaded.set(true);
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage.set(status === 404
          ? 'Doctor profile not found.'
          : status === 400
            ? 'Invalid doctor ID.'
            : status === 0
              ? 'Could not reach the server. Check your connection and try again.'
              : error instanceof TimeoutError
                ? 'Loading the doctor timed out. Check the server and try again.'
                : 'Unable to load the doctor profile. Please try again.');
      },
    });
  }

  private setDoctor(doctor: DoctorProfile): void {
    this.firstName = doctor.firstName;
    this.lastName = doctor.lastName;
    this.age = doctor.age;
    this.specialization = doctor.specialization;
    this.email = doctor.email;
    this.doctorFee = doctor.doctorFee;
    this.username = doctor.username;
    const parsedPhone = parsePhoneNumberFromString(doctor.phoneNumber);
    if (parsedPhone?.country !== undefined) {
      this.phoneCountry = parsedPhone.country;
      this.phoneNumber = parsedPhone.nationalNumber;
    } else {
      this.phoneNumber = doctor.phoneNumber;
    }
  }

  saveDoctor(form?: NgForm): void {
    if (this.isSubmitting()) {
      return;
    }

    if (this.isEditMode && !this.doctorLoaded()) {
      return;
    }

    if (form?.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    if (this.age === null || !Number.isInteger(this.age) || this.age < 1 || this.age > 120) {
      this.errorMessage.set(null);
      this.errorMessage.set('Enter a valid age between 1 and 120.');
      return;
    }

    if (this.doctorFee === null || !Number.isFinite(this.doctorFee) || this.doctorFee <= 0) {
      this.errorMessage.set('Enter a doctor fee greater than zero.');
      return;
    }

    this.errorMessage.set(null);
    const normalizedPhoneNumber = this.normalizePhoneNumber();
    if (normalizedPhoneNumber === null) {
      return;
    }

    if (this.isEditMode && this.doctorId === null) {
      this.errorMessage.set('A doctor ID is required to update this profile.');
      return;
    }

    this.isSubmitting.set(true);
    const request: UpdateDoctorRequest = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      age: this.age,
      specialization: this.specialization.trim(),
      email: this.email.trim(),
      phoneNumber: normalizedPhoneNumber,
      doctorFee: this.doctorFee,
      username: this.username.trim(),
    };
    const saveRequest = this.isEditMode
      ? this.doctorService.updateDoctor(this.doctorId!, request)
      : this.doctorService.createDoctor({
          ...request,
          password: this.password,
        } satisfies CreateDoctorRequest);
    saveRequest.pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: (doctor) => {
        const action = this.isEditMode ? 'updated' : 'created';
        const successMessage = `Doctor ${doctor.firstName} ${doctor.lastName} was ${action}.`;
        navigateWithHandling(this.router, ['/admin/doctors'], (reason, error) => {
          if (reason === 'cancelled') {
            this.errorMessage.set(`Doctor was ${action}, but navigation to the doctor list was cancelled.`);
            return;
          }
          console.error('Failed to navigate to the doctor list:', error);
          this.errorMessage.set(`Doctor was ${action}, but the doctor list could not be opened.`);
        }, { state: { successMessage } });
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        const responseMessage = getServerErrorMessage(error) ?? '';
        const isUsernameConflict = status === 409
          || responseMessage.includes('Username is not unique.');
        const message = (status === 400 ? getValidationErrorMessage(error) : null)
          ?? (isUsernameConflict
            ? 'Username is not unique.'
            : status === 403
              ? 'The server denied this request because your session does not have the ADMIN role. Sign out and sign in with an administrator account.'
            : status === 404
              ? 'Doctor profile not found.'
            : status === 0
              ? 'Could not reach the server. Check your connection and try again.'
              : error instanceof TimeoutError
                ? 'The request timed out. Check the server and try again.'
              : `Unable to ${this.isEditMode ? 'update' : 'create'} the doctor profile. Please try again.`);
        this.errorMessage.set(message);
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  onPhoneCountryChange(value: CountryCode): void {
    this.phoneCountry = value;
    this.phoneNumberError = null;
  }

  onPhoneNumberChange(value: string): void {
    this.phoneNumber = value;
    this.phoneNumberError = null;
  }

  get phoneCountryCallingCode(): string {
    return phoneCountryOptions.find((country) => country.code === this.phoneCountry)?.callingCode ?? '';
  }

  get phoneCountries(): PhoneCountryOption[] {
    return phoneCountryOptions;
  }

  private normalizePhoneNumber(): string | null {
    const parsed = parsePhoneNumberFromString(this.phoneNumber.trim(), this.phoneCountry);
    if (!parsed?.isValid() || parsed.country !== this.phoneCountry) {
      this.phoneNumberError = `Enter a valid phone number for ${this.countryNames.of(this.phoneCountry) ?? this.phoneCountry}.`;
      return null;
    }

    this.phoneNumberError = null;
    return parsed.number;
  }
}
