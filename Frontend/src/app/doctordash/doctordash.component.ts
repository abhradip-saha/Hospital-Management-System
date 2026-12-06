import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { TimeoutError, finalize, timeout } from 'rxjs';
import { navigateWithHandling } from '../navigation';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryService, DoctorProfile } from '../service/doctor-directory.service';

@Component({
  selector: 'app-doctordash.component',
  standalone: false,
  templateUrl: './doctordash.component.html',
  styleUrl: './doctordash.component.css',
})
export class DoctordashComponent implements OnInit {
  readonly profile = signal<DoctorProfile | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly isLoading = signal(false);

  constructor(
    private readonly doctorDirectoryService: DoctorDirectoryService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    if (this.isLoading()) {
      return;
    }

    this.errorMessage.set(null);
    this.isLoading.set(true);
    this.doctorDirectoryService.getMyProfile().pipe(
      timeout({ first: 15_000 }),
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: (profile) => this.profile.set(profile),
      error: (error: unknown) => {
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage.set(status === 0
          ? 'Could not reach the server. Check your connection and try again.'
          : status === 403
            ? 'Only a doctor can view this profile. Sign in with a doctor account.'
            : status === 404
              ? 'Your doctor profile was not found.'
              : error instanceof TimeoutError
                ? 'Loading your profile timed out. Check the server and try again.'
                : 'Unable to load your profile. Please try again.');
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
