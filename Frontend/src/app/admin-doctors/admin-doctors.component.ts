import { HttpErrorResponse } from '@angular/common/http';
import { Component, signal } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { AuthService } from '../service/auth.service';
import { AdminDoctorService } from '../service/admin-doctor.service';
import { phoneCountryOptions } from '../service/phone-country-options';
import { navigateWithHandling } from '../navigation';
import { getValidationErrorMessage } from '../validation-error';

@Component({
  selector: 'app-admin-doctors',
  standalone: false,
  templateUrl: './admin-doctors.component.html',
})
export class AdminDoctorsComponent {
  firstName = '';
  lastName = '';
  age: number | null = null;
  specialization = '';
  email = '';
  phoneCountry: CountryCode = 'IN';
  phoneNumber = '';
  phoneNumberError: string | null = null;
  username = '';
  password = '';
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly passwordVisible = signal(false);
  readonly phoneCountries = phoneCountryOptions;
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

  constructor(
    private readonly doctorService: AdminDoctorService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  createDoctor(form?: NgForm): void {
    if (this.isSubmitting()) {
      return;
    }

    if (form?.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.errorMessage.set(null);
    const normalizedPhoneNumber = this.normalizePhoneNumber();
    if (normalizedPhoneNumber === null) {
      return;
    }

    if (this.age === null || !Number.isInteger(this.age) || this.age < 1 || this.age > 120) {
      this.errorMessage.set('Enter a valid age between 1 and 120.');
      return;
    }

    this.isSubmitting.set(true);
    const request = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      age: this.age,
      specialization: this.specialization.trim(),
      email: this.email.trim(),
      phoneNumber: normalizedPhoneNumber,
      username: this.username.trim(),
      password: this.password,
    };
    this.doctorService.createDoctor(request).pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isSubmitting.set(false)),
    ).subscribe({
      next: (doctor) => {
        const successMessage = `Doctor ${doctor.firstName} ${doctor.lastName} was created.`;
        navigateWithHandling(this.router, ['/admin/doctors'], (reason, error) => {
          if (reason === 'cancelled') {
            this.errorMessage.set('Doctor was created, but navigation to the doctor list was cancelled.');
            return;
          }
          console.error('Failed to navigate to the doctor list:', error);
          this.errorMessage.set('Doctor was created, but the doctor list could not be opened.');
        }, { state: { successMessage } });
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        const message = (status === 400 ? getValidationErrorMessage(error) : null)
          ?? (status === 409
            ? 'Username is not unique.'
            : status === 403
              ? 'Only an administrator can create doctor profiles. Sign in with an admin account.'
            : status === 0
              ? 'Could not reach the server. Check your connection and try again.'
              : error instanceof TimeoutError
                ? 'The request timed out. Check the server and try again.'
              : 'Unable to create the doctor account. Please try again.');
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
    return this.phoneCountries.find((country) => country.code === this.phoneCountry)?.callingCode ?? '';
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
