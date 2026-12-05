import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { PatientService } from '../service/patient.service';
import { Patient } from '../class/patient.class';
import { navigateWithHandling } from '../navigation';
import { DocauthService } from '../service/docauth.service';

@Component({
  selector: 'app-doctordash.component',
  standalone: false,
  templateUrl: './doctordash.component.html',
  styleUrl: './doctordash.component.css',
})
export class DoctordashComponent {
  patients = signal<Patient[]>([]);
  searchTerm = signal('');
  urgencyFilter = signal('');
  bloodGroupFilter = signal('');
  urgencyOptions = computed(() =>
    [...new Set(this.patients().map((patient) => patient.urgency).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
  );
  bloodGroupOptions = computed(() =>
    [...new Set(this.patients().map((patient) => patient.blood).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
  );
  filteredPatients = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const urgency = this.urgencyFilter();
    const bloodGroup = this.bloodGroupFilter();

    return this.patients().filter((patient) => {
      const matchesSearch = [
        patient.name,
        String(patient.age ?? ''),
        patient.blood,
        patient.dose,
        patient.prescription,
        patient.urgency,
      ].some((value) => value.toLocaleLowerCase().includes(query));

      return (
        matchesSearch &&
        (!urgency || patient.urgency === urgency) &&
        (!bloodGroup || patient.blood === bloodGroup)
      );
    });
  });

  actionErrorMessage = '';
  loadErrorMessage = '';
  isLoading = false;
  deletingId: string | null = null;

  constructor(
    private patientService: PatientService,
    private docAuthService: DocauthService,
    private router: Router,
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
    this.urgencyFilter.set('');
    this.bloodGroupFilter.set('');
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
    navigateWithHandling(this.router, ['/view-patient', patient.id], (reason, error) => {
      if (reason === 'error') {
        console.error('Failed to open patient details:', error);
      }
      this.actionErrorMessage = reason === 'cancelled'
        ? 'Opening patient details was cancelled.'
        : 'Unable to open patient details. Please try again.';
    }, {
      state: { patient },
    });
  }

  deletePatient(id: string | undefined): void {
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this patient because its ID is missing.';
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
            : 'Unable to delete the patient. Please try again.';
      },
    });
  }

  
  logout() {
    this.docAuthService.logout();
    this.router.navigate(['home']);
  }
}
