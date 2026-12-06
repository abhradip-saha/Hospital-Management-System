import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryEntry, DoctorDirectoryService } from '../service/doctor-directory.service';

@Component({
  selector: 'app-patient-doctor-directory',
  standalone: false,
  templateUrl: './patient-doctor-directory.component.html',
})
export class PatientDoctorDirectoryComponent implements OnInit {
  doctors: DoctorDirectoryEntry[] = [];
  doctorError = '';
  isLoadingDoctors = false;

  constructor(
    private readonly doctorDirectoryService: DoctorDirectoryService,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.loadDoctors();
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
        console.error('Failed to load patient doctor directory:', error);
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
