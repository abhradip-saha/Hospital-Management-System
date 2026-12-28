import { HttpErrorResponse } from '@angular/common/http';
import { Component, Input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { AuthSession } from '../service/auth-session.service';
import { navigateWithHandling } from '../navigation';

@Component({
  selector: 'app-login',
  standalone: false,
  templateUrl: './doclogin.component.html',
  styleUrl: './doclogin.component.css',
})
export class LoginComponent {
  @Input() isPatientLogin = false;
  username = '';
  password = '';
  readonly errorMessage = signal<string | null>(null);
  readonly isSubmitting = signal(false);
  readonly passwordVisible = signal(false);
  readonly forgotPasswordMode = signal(false);
  readonly isResetting = signal(false);
  readonly resetSuccessMessage = signal<string | null>(null);
  resetIdentifier = '';
  resetNewPassword = '';
  resetPasswordConfirmation = '';
  resetRole: 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'MEDICINE' = 'DOCTOR';
  resetOtp = '';
  readonly otpRequested = signal(false);

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService,
  ) {}

  login(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.errorMessage.set(null);
    this.isSubmitting.set(true);
    this.authService.login(this.username.trim(), this.password).pipe(
      timeout({ first: 15_000 }),
      finalize(() => {
        this.isSubmitting.set(false);
      }),
    ).subscribe({
      next: (session: AuthSession) => {
        if (this.isPatientLogin !== (session.role === 'PATIENT')) {
          this.authService.logout();
          this.errorMessage.set(this.isPatientLogin
            ? 'This account is not a patient account. Use employee login instead.'
            : 'Patient accounts must use patient login.');
          return;
        }
        const destination = session.role === 'ADMIN'
          ? '/admin'
          : session.role === 'PATIENT'
            ? '/patient'
            : session.role === 'MEDICINE'
              ? '/medicine/dashboard'
              : '/doctor';
        navigateWithHandling(this.router, [destination], (reason, error) => {
          if (reason === 'cancelled') {
            this.errorMessage.set('Signed in, but navigation to your workspace was cancelled.');
            return;
          }
          console.error('Failed to navigate after login:', error);
          this.errorMessage.set('Signed in, but your workspace could not be opened.');
        });
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage.set(status === 401
          ? 'Invalid username/email or password.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : error instanceof TimeoutError
              ? 'The sign-in request timed out. Check the server and try again.'
            : 'Unable to sign in. Please try again.');
      },
    });
  }

  togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  openForgotPassword(): void {
    this.forgotPasswordMode.set(true);
    this.errorMessage.set(null);
    this.resetSuccessMessage.set(null);
    this.resetIdentifier = this.username.trim();
    this.resetRole = this.isPatientLogin ? 'PATIENT' : 'DOCTOR';
    this.resetOtp = '';
    this.otpRequested.set(false);
  }

  cancelForgotPassword(): void {
    this.forgotPasswordMode.set(false);
    this.errorMessage.set(null);
    this.resetSuccessMessage.set(null);
    this.otpRequested.set(false);
  }

  requestPasswordResetOtp(): void {
    if (this.isResetting()) {
      return;
    }
    this.errorMessage.set(null);
    this.resetSuccessMessage.set(null);
    if (!this.resetIdentifier.trim()) {
      this.errorMessage.set('Enter your username or email.');
      return;
    }
    this.isResetting.set(true);
    this.authService.requestPasswordResetOtp(
      this.resetIdentifier.trim(),
      this.isPatientLogin ? 'PATIENT' : this.resetRole,
    ).pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isResetting.set(false)),
    ).subscribe({
      next: (response) => {
        this.otpRequested.set(true);
        this.resetSuccessMessage.set(response.message);
      },
      error: (error: unknown) => {
        this.errorMessage.set(error instanceof HttpErrorResponse && error.status === 503
          ? 'Password reset delivery is not configured. Please contact support.'
          : 'Unable to send the OTP. Please try again.');
      },
    });
  }

  submitPasswordReset(): void {
    if (this.isResetting()) {
      return;
    }
    this.errorMessage.set(null);
    this.resetSuccessMessage.set(null);

    if (!this.resetIdentifier.trim()) {
      this.errorMessage.set('Enter your username or email.');
      return;
    }
    if (this.resetNewPassword.length < 8) {
      this.errorMessage.set('Password must be at least 8 characters.');
      return;
    }
    if (new TextEncoder().encode(this.resetNewPassword).length > 72) {
      this.errorMessage.set('Password must be no more than 72 UTF-8 bytes.');
      return;
    }
    if (this.resetNewPassword !== this.resetPasswordConfirmation) {
      this.errorMessage.set('Passwords do not match.');
      return;
    }
    if (!/^\d{6}$/.test(this.resetOtp.trim())) {
      this.errorMessage.set('Enter the 6-digit OTP.');
      return;
    }

    this.isResetting.set(true);
    this.authService.verifyPasswordResetOtp(
      this.resetIdentifier.trim(),
      this.resetOtp.trim(),
      this.resetNewPassword,
      this.isPatientLogin ? 'PATIENT' : this.resetRole,
    ).pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isResetting.set(false)),
    ).subscribe({
      next: (response) => {
        this.resetSuccessMessage.set(response.message);
        this.resetNewPassword = '';
        this.resetPasswordConfirmation = '';
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage.set(status === 404
          ? 'No matching account was found.'
          : status === 400
            ? 'Please check your account details and password.'
            : status === 0
              ? 'Could not reach the server. Check your connection and try again.'
              : 'Unable to reset password. Please try again.');
      },
    });
  }
}
