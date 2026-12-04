import { Component, computed, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PatientService } from '../service/patient.service';
import { Patient } from '../class/patient.class';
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
        patient.age,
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

  constructor(
    private patientService: PatientService,
    private docAuthService: DocauthService,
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

  
  logout() {
    this.docAuthService.logout();
    this.router.navigate(['home']);
  }
}
