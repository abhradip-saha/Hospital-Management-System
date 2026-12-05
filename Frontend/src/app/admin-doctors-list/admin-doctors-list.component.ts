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
  readonly actionErrorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly isLoading = signal(false);
  readonly deletingId = signal<string | null>(null);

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

  deleteDoctor(doctor: DoctorProfile): void {
    if (this.deletingId() !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Delete ${doctor.firstName} ${doctor.lastName} and their login account?`,
    );
    if (!confirmed) {
      return;
    }

    this.actionErrorMessage.set(null);
    this.successMessage.set(null);
    this.deletingId.set(doctor.id);
    this.doctorService.deleteDoctor(doctor.id).pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.deletingId.set(null)),
    ).subscribe({
      next: () => {
        this.doctors.update((doctors) => doctors.filter((item) => item.id !== doctor.id));
        this.successMessage.set(`Doctor ${doctor.firstName} ${doctor.lastName} was deleted.`);
      },
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.actionErrorMessage.set(status === 0
          ? 'Could not reach the server. Check your connection and try again.'
          : status === 403
            ? 'Only an administrator can delete doctor profiles.'
            : status === 404
              ? 'Doctor profile not found. Reload the directory and try again.'
              : error instanceof TimeoutError
                ? 'The delete request timed out. Check the server and try again.'
                : 'Unable to delete the doctor. Please try again.');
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
