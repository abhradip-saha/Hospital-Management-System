import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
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
  profileError = '';
  isLoadingProfile = false;

  constructor(
    private readonly patientService: PatientService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadProfile();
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

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/patient-login']);
  }
}
