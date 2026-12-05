import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { getValidationErrorMessage } from '../validation-error';

@Component({
  selector: 'app-admin-doctors',
  standalone: false,
  templateUrl: './admin-doctors.component.html',
})
export class AdminDoctorsComponent {
  username = '';
  password = '';
  errorMessage: string | null = null;
  successMessage: string | null = null;
  isSubmitting = false;

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  createDoctor(): void {
    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = null;
    this.successMessage = null;
    this.isSubmitting = true;
    const username = this.username.trim();
    this.authService.createDoctorAccount({ username, password: this.password }).subscribe({
      next: (account) => {
        this.isSubmitting = false;
        this.successMessage = `Doctor account "${account.username}" was created.`;
        this.username = '';
        this.password = '';
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = (status === 400 ? getValidationErrorMessage(error) : null)
          ?? (status === 409
            ? 'That username is already in use.'
            : status === 0
              ? 'Could not reach the server. Check your connection and try again.'
              : 'Unable to create the doctor account. Please try again.');
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
