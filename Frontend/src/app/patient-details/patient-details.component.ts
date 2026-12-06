import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Patient } from '../class/patient.class';
import { navigateWithHandling } from '../navigation';
import { PatientService } from '../service/patient.service';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';

@Component({
  selector: 'app-patient-details',
  standalone: false,
  templateUrl: './patient-details.component.html',
  styleUrl: './patient-details.component.css',
})
export class PatientDetailsComponent {
  patient: Patient = new Patient();
  errorMessage = '';
  navigationErrorMessage = '';
  isLoading = true;
  patientId: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private patientService: PatientService,
    private authService: AuthService,
    private authSession: AuthSessionService,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam === null) {
      this.errorMessage = 'Patient ID is required.';
      this.isLoading = false;
      return;
    }

    this.patientId = idParam;
    const navigationPatient: unknown = window.history.state?.patient;
    if (this.isPatientForId(navigationPatient, idParam)) {
      this.patient = navigationPatient;
      this.isLoading = false;
      return;
    }

    this.loadPatient(idParam);
  }

  retryLoadPatient(): void {
    if (this.patientId === null) {
      this.errorMessage = 'A patient ID is required to load this patient.';
      return;
    }

    this.loadPatient(this.patientId);
  }

  private loadPatient(id: string): void {
    this.errorMessage = '';
    this.isLoading = true;
    this.patientService.getPatientById(id).subscribe({
      next: (patient) => {
        this.patient = patient;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load patient:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 404
          ? 'Patient not found.'
          : status === 400
            ? 'Invalid patient ID.'
            : 'Unable to load the patient. Please try again.';
        this.isLoading = false;
      },
    });
  }

  private isPatientForId(value: unknown, id: string): value is Patient {
    return (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      value.id === id
    );
  }

  goToDashboard(): void {
    this.navigationErrorMessage = '';
    const dashboard = this.authSession.getHomeRoute();
    navigateWithHandling(this.router, [dashboard], (reason, error) => {
      if (reason === 'error') {
        console.error('Failed to return to the dashboard:', error);
      }
      this.navigationErrorMessage = reason === 'cancelled'
        ? 'Returning to the dashboard was cancelled.'
        : 'Unable to return to the dashboard. Please try again.';
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
