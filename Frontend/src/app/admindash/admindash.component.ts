import { Component, computed, signal } from '@angular/core';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';
import { Router } from '@angular/router';
import { AdminAuthService } from '../service/admin-auth.service';

@Component({
  selector: 'app-admindash',
  templateUrl: './admindash.component.html',
  styleUrl: './admindash.component.css',
  standalone: false,
})
export class Admindash {
  patients = signal<Patient[]>([]);
  searchTerm = signal('');
  urgencyFilter = signal('');
  urgencyOptions = computed(() =>
    [...new Set(this.patients().map((patient) => patient.urgency).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
  );
  filteredPatients = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const urgency = this.urgencyFilter();

    return this.patients().filter((patient) => {
      const matchesSearch = [
        patient.name,
        patient.age,
        patient.fees,
        patient.urgency,
      ].some((value) => value.toLocaleLowerCase().includes(query));

      return matchesSearch && (!urgency || patient.urgency === urgency);
    });
  });

  actionErrorMessage = '';

  constructor(
    private patientService: PatientService,
    private router: Router,
    private adminAuthService: AdminAuthService,
  ) {}

  ngOnInit(): void {
    this.getPatients();
  }

  getPatients(): void {
    this.patientService.getPatientList().subscribe((data) => {
      this.patients.set(data);
    });
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.urgencyFilter.set('');
  }

  updatePatient(patient: Patient): void {
    if (patient.id === undefined) {
      this.actionErrorMessage = 'Cannot update this patient because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.router.navigate(['/edit-patient', patient.id], {
      state: { patient },
    });
  }

  deletePatient(id: string | undefined): void {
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

  logout() {
    this.adminAuthService.logout();
    this.router.navigate(['home']);
  }
}
