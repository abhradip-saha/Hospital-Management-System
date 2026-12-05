import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { navigateWithHandling } from '../navigation';
import { AdminDoctorService, DoctorProfile } from '../service/admin-doctor.service';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-admin-doctors-list',
  standalone: false,
  templateUrl: './admin-doctors-list.component.html',
})
export class AdminDoctorsListComponent implements OnInit {
  readonly doctors = signal<DoctorProfile[]>([]);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly isLoading = signal(false);

  constructor(
    private readonly doctorService: AdminDoctorService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {
    const navigationMessage = this.router.getCurrentNavigation()?.extras.state?.['successMessage'];
    if (typeof navigationMessage === 'string') {
      this.successMessage.set(navigationMessage);
    }
  }

  ngOnInit(): void {
    this.loadDoctors();
  }

  loadDoctors(): void {
    if (this.isLoading()) {
      return;
    }

    this.errorMessage.set(null);
    this.isLoading.set(true);
    this.doctorService.getDoctors().pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: (doctors) => this.doctors.set(doctors),
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage.set(status === 0
          ? 'Could not reach the server. Check your connection and try again.'
          : status === 403
            ? 'Only an administrator can view the doctor directory. Sign in with an admin account.'
          : error instanceof TimeoutError
            ? 'Loading doctors timed out. Check the server and try again.'
            : 'Unable to load doctors. Please try again.');
      },
    });
  }

  logout(): void {
    this.authService.logout();
    navigateWithHandling(this.router, ['/login'], (_reason, error) => {
      console.error('Failed to navigate to login after logout:', error);
    });
  }
}
