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
}
