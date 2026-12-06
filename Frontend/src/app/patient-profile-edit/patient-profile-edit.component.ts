import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { Router } from '@angular/router';
import { Patient } from '../class/patient.class';
import { navigateWithHandling } from '../navigation';
import { AuthService } from '../service/auth.service';
import { PatientService } from '../service/patient.service';
import { phoneCountryOptions } from '../service/phone-country-options';
import { getValidationErrorMessage } from '../validation-error';

@Component({
  selector: 'app-patient-profile-edit',
  standalone: false,
  templateUrl: './patient-profile-edit.component.html',
})
export class PatientProfileEditComponent implements OnInit {
  profile: Patient | null = null;
  phoneCountry: CountryCode = 'IN';
  phoneNumberError: string | null = null;
  errorMessage = '';
  isLoading = false;
  isSaving = false;
  saveCompleted = false;
  readonly phoneCountries = phoneCountryOptions;
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

  constructor(
    private readonly patientService: PatientService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.patientService.getMyProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.setPhoneCountryFromNumber(profile.phoneNumber);
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load profile for editing:', error);
        this.errorMessage = 'Unable to load your profile. Retry before editing.';
        this.isLoading = false;
      },
    });
  }

  onPhoneNumberChange(value: string): void {
    if (this.profile !== null) {
      this.profile.phoneNumber = value;
    }
    this.phoneNumberError = null;
  }

  onPhoneCountryChange(value: CountryCode): void {
    this.phoneCountry = value;
    this.phoneNumberError = null;
  }

  saveProfile(): void {
    if (this.profile === null || this.isSaving || this.saveCompleted) {
      return;
    }

    this.errorMessage = '';
    if (this.profile.age === null) {
      this.errorMessage = 'Age is required.';
      return;
    }
    if (!this.normalizePhoneNumber()) {
      return;
    }

    this.isSaving = true;
    this.patientService.updateMyProfile({
      name: this.profile.name.trim(),
      age: this.profile.age,
      blood: this.profile.blood,
      email: this.profile.email?.trim() || null,
      phoneNumber: this.profile.phoneNumber,
    }).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.isSaving = false;
        this.saveCompleted = true;
        navigateWithHandling(this.router, ['/patient'], (reason, error) => {
          if (reason === 'error') {
            console.error('Failed to return to patient profile after saving:', error);
          }
          this.errorMessage = reason === 'cancelled'
            ? 'Profile saved, but navigation back to your profile was cancelled.'
            : 'Profile saved, but could not return to your profile.';
        });
      },
      error: (error: unknown) => {
        console.error('Failed to update patient profile:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 400
          ? getValidationErrorMessage(error) ?? 'Profile details were rejected. Check the entered values.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : 'Unable to update your profile. Please try again.';
        this.isSaving = false;
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/patient-login']);
  }

  private setPhoneCountryFromNumber(value: string): void {
    const parsed = parsePhoneNumberFromString(value);
    if (parsed?.country !== undefined) {
      this.phoneCountry = parsed.country;
    }
  }

  private normalizePhoneNumber(): boolean {
    if (this.profile === null) {
      return false;
    }

    const parsed = parsePhoneNumberFromString(this.profile.phoneNumber, this.phoneCountry);
    if (!parsed?.isValid() || parsed.country !== this.phoneCountry) {
      this.phoneNumberError =
        `Enter a valid phone number for ${this.countryNames.of(this.phoneCountry) ?? this.phoneCountry}.`;
      this.errorMessage = this.phoneNumberError;
      return false;
    }

    this.profile.phoneNumber = parsed.number;
    this.phoneNumberError = null;
    return true;
  }
}
