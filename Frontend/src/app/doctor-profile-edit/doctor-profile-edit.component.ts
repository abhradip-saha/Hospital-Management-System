import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import { Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { navigateWithHandling } from '../navigation';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryService, DoctorProfile } from '../service/doctor-directory.service';
import { phoneCountryOptions } from '../service/phone-country-options';
import { getValidationErrorMessage } from '../validation-error';

@Component({
  selector: 'app-doctor-profile-edit',
  standalone: false,
  templateUrl: './doctor-profile-edit.component.html',
})
export class DoctorProfileEditComponent implements OnInit {
  profile: DoctorProfile | null = null;
  phoneCountry: CountryCode = 'IN';
  phoneNumberError: string | null = null;
  errorMessage = '';
  isLoading = false;
  isSaving = false;
  saveCompleted = false;
  readonly phoneCountries = phoneCountryOptions;
  private readonly countryNames = new Intl.DisplayNames(['en'], { type: 'region' });

  constructor(
    private readonly doctorService: DoctorDirectoryService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    if (this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.doctorService.getMyProfile().pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isLoading = false),
    ).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.setPhoneCountryFromNumber(profile.phoneNumber);
      },
      error: (error: unknown) => {
        console.error('Failed to load doctor profile for editing:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 0
          ? 'Could not reach the server. Check your connection and try again.'
          : status === 403
            ? 'Only a doctor can edit this profile. Sign in with a doctor account.'
            : status === 404
              ? 'Your doctor profile was not found.'
              : error instanceof TimeoutError
                ? 'Loading your profile timed out. Check the server and try again.'
                : 'Unable to load your profile. Retry before editing.';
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
    if (!Number.isInteger(this.profile.age) || this.profile.age < 1 || this.profile.age > 120) {
      this.errorMessage = 'Enter a valid age between 1 and 120.';
      return;
    }

    const phoneNumber = this.normalizePhoneNumber();
    if (phoneNumber === null) {
      return;
    }

    this.isSaving = true;
    this.doctorService.updateMyProfile({
      firstName: this.profile.firstName.trim(),
      lastName: this.profile.lastName.trim(),
      age: this.profile.age,
      specialization: this.profile.specialization.trim(),
      email: this.profile.email.trim(),
      phoneNumber,
      doctorFee: this.profile.doctorFee,
    }).pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isSaving = false),
    ).subscribe({
      next: (profile) => {
        this.profile = profile;
        this.saveCompleted = true;
        navigateWithHandling(this.router, ['/doctor'], (reason, error) => {
          if (reason === 'cancelled') {
            this.errorMessage = 'Profile saved, but navigation back to your profile was cancelled.';
            return;
          }
          console.error('Failed to return to doctor profile after saving:', error);
          this.errorMessage = 'Profile saved, but could not return to your profile.';
        });
      },
      error: (error: unknown) => {
        console.error('Failed to update doctor profile:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 400
          ? getValidationErrorMessage(error) ?? 'Profile details were rejected. Check the entered values.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : status === 403
              ? 'Only a doctor can edit this profile. Sign in with a doctor account.'
              : error instanceof TimeoutError
                ? 'Updating your profile timed out. Check the server and try again.'
                : 'Unable to update your profile. Please try again.';
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }

  private setPhoneCountryFromNumber(value: string): void {
    const parsed = parsePhoneNumberFromString(value);
    if (parsed?.country !== undefined) {
      this.phoneCountry = parsed.country;
    }
  }

  private normalizePhoneNumber(): string | null {
    if (this.profile === null) {
      return null;
    }

    const parsed = parsePhoneNumberFromString(this.profile.phoneNumber, this.phoneCountry);
    if (!parsed?.isValid() || parsed.country !== this.phoneCountry) {
      this.phoneNumberError =
        `Enter a valid phone number for ${this.countryNames.of(this.phoneCountry) ?? this.phoneCountry}.`;
      this.errorMessage = this.phoneNumberError;
      return null;
    }

    this.phoneNumberError = null;
    return parsed.number;
  }
}
