import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';

@Component({
  selector: 'app-patient-details',
  standalone: false,
  templateUrl: './patient-details.component.html',
  styleUrl: './patient-details.component.css',
})
export class PatientDetailsComponent {
  patient: Patient = new Patient();
  errorMessage = '';
  isLoading = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private patientService: PatientService,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');

    if (idParam === null) {
      this.errorMessage = 'Patient ID is required.';
      this.isLoading = false;
      return;
    }

    const navigationPatient: unknown = window.history.state?.patient;
    if (this.isPatientForId(navigationPatient, idParam)) {
      this.patient = navigationPatient;
      this.isLoading = false;
      return;
    }

    this.patientService.getPatientById(idParam).subscribe({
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

  goToDoctorDashboard(): void {
    this.router.navigate(['/doctor']);
  }
}
