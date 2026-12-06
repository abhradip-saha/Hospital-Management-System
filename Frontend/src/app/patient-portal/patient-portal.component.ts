import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DoctorDirectoryEntry, DoctorDirectoryService } from '../service/doctor-directory.service';
import { AuthService } from '../service/auth.service';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';

@Component({
  selector: 'app-patient-portal',
  standalone: false,
  templateUrl: './patient-portal.component.html',
})
export class PatientPortalComponent implements OnInit {
  profile: Patient | null = null;
  doctors: DoctorDirectoryEntry[] = [];
  profileError = '';
  doctorError = '';
  isLoadingProfile = false;
  isLoadingDoctors = false;

  constructor(
    private readonly patientService: PatientService,
    private readonly doctorDirectoryService: DoctorDirectoryService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
    this.loadDoctors();
  }

  loadProfile(): void {
    this.isLoadingProfile = true;
    this.profileError = '';
    this.patientService.getMyProfile().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.isLoadingProfile = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load patient profile:', error);
        this.profileError = 'Unable to load your profile. Retry to view your details.';
        this.isLoadingProfile = false;
      },
    });
  }

  loadDoctors(): void {
    this.isLoadingDoctors = true;
    this.doctorError = '';
    this.doctorDirectoryService.getDoctors().subscribe({
      next: (doctors) => {
        this.doctors = doctors;
        this.isLoadingDoctors = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load doctor directory:', error);
        this.doctorError = 'Unable to load the doctor directory. Retry to see available doctors.';
        this.isLoadingDoctors = false;
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/patient-login']);
  }
}
