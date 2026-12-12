import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Patient } from '../class/patient.class';
import { navigateWithHandling } from '../navigation';
import { PatientService } from '../service/patient.service';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { getServerErrorMessage } from '../validation-error';

@Component({
  selector: 'app-admindash',
  templateUrl: './admindash.component.html',
  styleUrl: './admindash.component.css',
  standalone: false,
})
export class Admindash {
  patients = signal<Patient[]>([]);
  searchTerm = signal('');
  filteredPatients = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();

    return this.patients().filter((patient) => {
      const matchesSearch = [
        patient.name,
        String(patient.age ?? ''),
        patient.username,
        patient.email ?? '',
        patient.phoneNumber,
      ].some((value) => value.toLocaleLowerCase().includes(query));

      return matchesSearch;
    });
  });

  actionErrorMessage = '';
  loadErrorMessage = '';
  isLoading = false;
  deletingId: string | null = null;

  constructor(
    private patientService: PatientService,
    private router: Router,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    this.getPatients();
  }

  getPatients(): void {
    this.isLoading = true;
    this.loadErrorMessage = '';
    this.patientService.getPatientList().subscribe({
      next: (data) => {
        this.patients.set(data);
        this.actionErrorMessage = '';
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load patients:', error);
        this.loadErrorMessage = 'Unable to load patients. Please try again.';
        this.isLoading = false;
      },
    });
  }

  clearFilters(): void {
    this.searchTerm.set('');
  }

  updatePatient(patient: Patient): void {
    if (patient.id === undefined) {
      this.actionErrorMessage = 'Cannot update this patient because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    navigateWithHandling(this.router, ['/edit-patient', patient.id], (reason, error) => {
      if (reason === 'error') {
        console.error('Failed to open patient editor:', error);
      }
      this.actionErrorMessage = reason === 'cancelled'
        ? 'Opening the patient editor was cancelled.'
        : 'Unable to open the patient editor. Please try again.';
    }, {
      state: { patient },
    });
  }

  deletePatient(patient: Patient): void {
    const id = patient.id;
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this patient because its ID is missing.';
      return;
    }

    if (!window.confirm(`Delete patient ${patient.name}? This action cannot be undone.`)) {
      return;
    }

    this.actionErrorMessage = '';
    this.deletingId = id;
    this.patientService.deletePatient(id).subscribe({
      next: () => {
        this.deletingId = null;
        this.getPatients();
      },
      error: (error: unknown) => {
        console.error('Failed to delete patient:', error);
        this.deletingId = null;
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Patient not found.'
            : error instanceof HttpErrorResponse && error.status === 409
              ? getServerErrorMessage(error) ?? 'Patient has appointments and cannot be deleted.'
              : 'Unable to delete the patient. Please try again.';
      },
    });
  }

  logout() {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
