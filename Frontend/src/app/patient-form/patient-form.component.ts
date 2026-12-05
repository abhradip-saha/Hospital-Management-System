import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';

@Component({
  selector: 'app-patient-form',
  standalone: false,
  templateUrl: './patient-form.component.html',
  styleUrl: './patient-form.component.css',
})
export class PatientFormComponent {
  patient: Patient = new Patient();
  errorMessage: string | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  patientLoaded = false;
  returnRoute: '/admin' | '/doctor' = '/admin';
  private patientId: string | null = null;

  constructor(
    private patientService: PatientService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    if (this.route.snapshot.queryParamMap.get('returnTo') === '/doctor') {
      this.returnRoute = '/doctor';
    }

    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    this.isEditMode = true;
    this.patientId = idParam;
    const navigationPatient: unknown = window.history.state?.patient;
    if (this.isPatientForId(navigationPatient, idParam)) {
      this.patient = navigationPatient;
      this.patientLoaded = true;
      return;
    }

    this.isLoading = true;
    this.patientService.getPatientById(idParam).subscribe({
      next: (patient) => {
        this.patient = patient;
        this.patientLoaded = true;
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
      value.id === id &&
      'name' in value &&
      typeof value.name === 'string' &&
      'age' in value &&
      typeof value.age === 'string' &&
      'blood' in value &&
      typeof value.blood === 'string' &&
      'prescription' in value &&
      typeof value.prescription === 'string' &&
      'dose' in value &&
      typeof value.dose === 'string' &&
      'fees' in value &&
      typeof value.fees === 'string' &&
      'urgency' in value &&
      typeof value.urgency === 'string'
    );
  }

  savePatient(): void {
    this.errorMessage = null;
    this.isSaving = true;
    const handleSuccess = (patient: Patient) => {
      console.log(this.isEditMode ? 'Patient updated:' : 'Patient created:', patient);
      this.isSaving = false;
      this.goToPatientList();
    };
    const handleError = (error: unknown) => {
      console.error(`Failed to ${this.isEditMode ? 'update' : 'create'} patient:`, error);
      const status = error instanceof HttpErrorResponse ? error.status : null;
      this.errorMessage = status === 404
        ? 'Patient not found.'
        : status === 400
          ? 'Invalid patient ID.'
          : `Unable to ${this.isEditMode ? 'update' : 'create'} the patient. Please try again.`;
      this.isSaving = false;
    };

    if (this.isEditMode) {
      if (this.patientId === null) {
        this.errorMessage = 'A patient ID is required to update this patient.';
        this.isSaving = false;
        return;
      }

      this.patientService.updatePatient(this.patientId, this.patient).subscribe({
        next: handleSuccess,
        error: handleError,
      });
      return;
    }

    this.patientService.createPatient(this.patient).subscribe({
      next: handleSuccess,
      error: handleError,
    });
  }

  goToPatientList(): void {
    this.router.navigate([this.returnRoute]);
  }
}
