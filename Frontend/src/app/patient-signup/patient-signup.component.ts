import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-patient-signup',
  standalone: false,
  templateUrl: './patient-signup.component.html',
})
export class PatientSignupComponent {
  name = '';
  email = '';
  phoneNumber = '';
  age: number | null = null;
  blood = '';
  username = '';
  password = '';
  errorMessage = '';
  isSubmitting = false;
  registrationComplete = false;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  signUp(): void {
    if (this.isSubmitting || this.registrationComplete) {
      return;
    }

    this.errorMessage = '';
    this.isSubmitting = true;
    this.authService.registerPatient({
      name: this.name.trim(),
      email: this.email.trim() || null,
      phoneNumber: this.phoneNumber.trim(),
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
        this.errorMessage = status === 409
          ? 'That username is already in use. Choose another username.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : status === 400
              ? 'Some details are invalid. Review the form and try again.'
              : 'Unable to create your account. Please try again.';
      },
    });
  }
}
