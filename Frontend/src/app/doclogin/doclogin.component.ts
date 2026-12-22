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
}
