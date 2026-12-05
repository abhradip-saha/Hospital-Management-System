import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { Router } from '@angular/router';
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
  username = '';
  password = '';
  errorMessage: string | null = null;
  isSubmitting = false;

  constructor(
    private readonly router: Router,
    private readonly authService: AuthService,
  ) {}

  login(): void {
    if (this.isSubmitting) {
      return;
    }

    this.errorMessage = null;
    this.isSubmitting = true;
    this.authService.login(this.username.trim(), this.password).subscribe({
      next: (session: AuthSession) => {
        this.isSubmitting = false;
        const destination = session.role === 'ADMIN' ? '/admin' : '/doctor';
        navigateWithHandling(this.router, [destination], (reason, error) => {
          if (reason === 'cancelled') {
            this.errorMessage = 'Signed in, but navigation to your workspace was cancelled.';
            return;
          }
          console.error('Failed to navigate after login:', error);
          this.errorMessage = 'Signed in, but your workspace could not be opened.';
        });
      },
      error: (error: unknown) => {
        this.isSubmitting = false;
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 401
          ? 'Invalid username or password.'
          : status === 0
            ? 'Could not reach the server. Check your connection and try again.'
            : 'Unable to sign in. Please try again.';
      },
    });
  }
}
