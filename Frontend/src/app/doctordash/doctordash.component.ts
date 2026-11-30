import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PatientService } from '../service/patient.service';
import { Patient } from '../class/patient.class';

@Component({
  selector: 'app-doctordash.component',
  standalone: false,
  templateUrl: './doctordash.component.html',
  styleUrl: './doctordash.component.css',
})
export class DoctordashComponent {
  patients = signal<Patient[]>([]);

  actionErrorMessage = '';

  constructor(
    private patientService: PatientService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.getPatients();
  }

  getPatients(): void {
    this.patientService.getPatientList().subscribe((data) => {
      this.patients.set(data);
    });
  }

  updatePatient(patient: Patient): void {
    if (patient.id === undefined) {
      this.actionErrorMessage = 'Cannot update this patient because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.router.navigate(['/edit-patient', patient.id], {
      queryParams: { returnTo: '/doctor' },
      state: { patient },
    });
  }

  viewPatient(patient: Patient): void {
    if (patient.id === undefined) {
      this.actionErrorMessage = 'Cannot view this patient because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.router.navigate(['/view-patient', patient.id], {
      state: { patient },
    });
  }

  deletePatient(id: number | undefined): void {
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this patient because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.patientService.deletePatient(id).subscribe({
      next: () => this.getPatients(),
      error: (error: unknown) => {
        console.error('Failed to delete patient:', error);
        this.actionErrorMessage = 'Unable to delete the patient. Please try again.';
      },
    });
  }
}
