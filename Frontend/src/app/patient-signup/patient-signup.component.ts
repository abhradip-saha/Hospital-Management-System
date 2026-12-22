import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { AuthService } from '../service/auth.service';
import { PhoneCountryOption, phoneCountryOptions } from '../service/phone-country-options';

@Component({
  selector: 'app-patient-signup',
  standalone: false,
  templateUrl: './patient-signup.component.html',
  styleUrl: './patient-signup.component.css',
})
export class PatientSignupComponent {
  name = '';
  nameError: string | null = null;
  email = '';
  phoneCountry: CountryCode = 'IN';
  phoneNumber = '';
  phoneNumberError: string | null = null;
  age: number | null = null;
  ageError: string | null = null;
  blood = '';
  username = '';
  password = '';
  passwordError: string | null = null;
  errorMessage = '';
  isSubmitting = false;
  registrationComplete = false;
  readonly phoneCountries: PhoneCountryOption[] = phoneCountryOptions;
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  get phoneCountryCallingCode(): string {
    return this.phoneCountries.find((country) => country.code === this.phoneCountry)?.callingCode ?? '';
  }

  onNameChange(value: string): void {
    this.name = value;
    this.nameError = null;
  }

  onAgeChange(value: number | null): void {
    this.age = value;
    this.ageError = null;
  }

  onPasswordChange(value: string): void {
    this.password = value;
    this.passwordError = null;
  }

  onPhoneCountryChange(country: CountryCode): void {
    this.phoneCountry = country;
    this.phoneNumberError = null;
  }

  onPhoneNumberChange(value: string): void {
    this.phoneNumber = value;
    this.phoneNumberError = null;
  }

  validatePhoneNumber(): boolean {
    if (!this.phoneNumber.trim()) {
      this.phoneNumberError = null;
      return false;
    }

    return this.getNormalizedPhoneNumber() !== null;
  }

  private getNormalizedPhoneNumber(): string | null {
    const parsed = parsePhoneNumberFromString(this.phoneNumber.trim(), this.phoneCountry);
    if (!parsed?.isValid() || parsed.country !== this.phoneCountry) {
      this.phoneNumberError = `Enter a valid phone number for ${this.countryNames.of(this.phoneCountry) ?? this.phoneCountry}.`;
      return null;
    }

    this.phoneNumberError = null;
    return parsed.number;
  }

  signUp(form: NgForm): void {
    if (this.isSubmitting || this.registrationComplete) {
      return;
    }

    this.errorMessage = '';
    this.nameError = this.name.trim() ? null : 'Full name is required.';
    this.ageError = this.age !== null && Number.isInteger(this.age) && this.age >= 0
      ? null
      : 'Enter a whole number age of zero or more.';
    this.passwordError = new TextEncoder().encode(this.password).length <= 72
      ? null
      : 'Password must be no more than 72 bytes.';
    if (form.invalid || this.nameError || this.ageError || this.passwordError) {
      form.control.markAllAsTouched();
      return;
    }

    const normalizedPhoneNumber = this.getNormalizedPhoneNumber();
    if (normalizedPhoneNumber === null) {
      return;
    }

    this.isSubmitting = true;
    this.authService.registerPatient({
      name: this.name.trim(),
      email: this.email.trim() || null,
      phoneNumber: normalizedPhoneNumber,
      age: this.age,
      blood: this.blood,
      username: this.username.trim(),
      password: this.password,
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.registrationComplete = true;
        void this.router.navigate(['/patient-login'], {
          state: { signupComplete: true },
        });
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        const status = error instanceof HttpErrorResponse ? error.status : null;
        const responseMessage = error instanceof HttpErrorResponse
          && typeof error.error?.message === 'string'
          ? error.error.message
          : null;
        this.errorMessage = status === 409
          ? responseMessage === 'Email is not unique.'
            ? 'That email is already in use. Use another email address.'
            : 'That username is already in use. Choose another username.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : status === 400
              ? 'Some details are invalid. Review the form and try again.'
              : 'Unable to create your account. Please try again.';
      },
    });
  }
}
