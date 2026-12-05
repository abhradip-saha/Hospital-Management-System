import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { AdminDoctorService } from '../service/admin-doctor.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { AdminDoctorsComponent } from './admin-doctors.component';

describe('AdminDoctorsComponent', () => {
  let fixture: ComponentFixture<AdminDoctorsComponent>;
  let component: AdminDoctorsComponent;
  let createDoctor: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const doctorService = { createDoctor: vi.fn() };
    createDoctor = doctorService.createDoctor;

    await TestBed.configureTestingModule({
      declarations: [AdminDoctorsComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AdminDoctorService, useValue: doctorService },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole: () => 'ADMIN' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDoctorsComponent);
    component = fixture.componentInstance;
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('toggles the doctor password visibility', () => {
    const passwordInput = fixture.nativeElement.querySelector('#doctor-password') as HTMLInputElement;
    const showButton = fixture.nativeElement.querySelector('[aria-label="Show password"]') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    showButton.click();
    fixture.detectChanges();

    expect(passwordInput.type).toBe('text');
    expect(fixture.nativeElement.querySelector('[aria-label="Hide password"]')).not.toBeNull();
  });

  it('renders backend validation errors and clears the submitting state', async () => {
    createDoctor.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 400,
      error: {
        fieldErrors: { username: 'Username format is invalid.' },
      },
    })));
    fixture.autoDetectChanges();
    component.firstName = 'Ada';
    component.lastName = 'Lovelace';
    component.age = 36;
    component.specialization = 'Cardiology';
    component.email = 'ada@example.com';
    component.phoneCountry = 'US';
    component.phoneNumber = '4155552671';
    component.username = 'Abhradip Saha';
    component.password = 'secure-doctor-password';

    component.createDoctor();
    await fixture.whenStable();

    expect(component.errorMessage()).toContain('username: Username format is invalid.');
    expect(component.isSubmitting()).toBe(false);
    expect(fixture.nativeElement.querySelector('.alert-danger')?.textContent)
      .toContain('Username format is invalid.');
  });

  it('explains that doctor creation requires an administrator account', async () => {
    createDoctor.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    component.firstName = 'Ada';
    component.lastName = 'Lovelace';
    component.age = 36;
    component.specialization = 'Cardiology';
    component.email = 'ada@example.com';
    component.phoneCountry = 'US';
    component.phoneNumber = '4155552671';
    component.username = 'doctor1';
    component.password = 'secure-doctor-password';

    component.createDoctor();
    await fixture.whenStable();

    expect(component.errorMessage()).toBe(
      'Only an administrator can create doctor profiles. Sign in with an admin account.',
    );
    expect(component.isSubmitting()).toBe(false);
  });

  it('shows a username conflict message for an existing username', async () => {
    createDoctor.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    component.firstName = 'Ada';
    component.lastName = 'Lovelace';
    component.age = 36;
    component.specialization = 'Cardiology';
    component.email = 'ada@example.com';
    component.phoneCountry = 'US';
    component.phoneNumber = '4155552671';
    component.username = 'doctor1';
    component.password = 'secure-doctor-password';

    component.createDoctor();
    await fixture.whenStable();

    expect(component.errorMessage()).toBe('Username is not unique.');
  });

  it('stops waiting and displays a timeout message when the request never responds', async () => {
    createDoctor.mockReturnValue(NEVER);
    vi.useFakeTimers();

    try {
      component.firstName = 'Ada';
      component.lastName = 'Lovelace';
      component.age = 36;
      component.specialization = 'Cardiology';
      component.email = 'ada@example.com';
      component.phoneCountry = 'US';
      component.phoneNumber = '4155552671';
      component.username = 'doctor1';
      component.password = 'secure-doctor-password';
      component.createDoctor();
      vi.advanceTimersByTime(15_000);
      await fixture.whenStable();

      expect(component.errorMessage()).toBe('The request timed out. Check the server and try again.');
      expect(component.isSubmitting()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('creates a doctor profile and navigates to the doctor directory', async () => {
    createDoctor.mockReturnValue(of({
      id: 'doctor-id',
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      username: 'doctor1',
    }));
    const router = TestBed.inject(Router);

    component.firstName = ' Ada ';
    component.lastName = ' Lovelace ';
    component.age = 36;
    component.specialization = ' Cardiology ';
    component.email = ' ada@example.com ';
    component.phoneCountry = 'US';
    component.phoneNumber = ' 4155552671 ';
    component.username = ' doctor1 ';
    component.password = 'secure-doctor-password';
    component.createDoctor();
    await fixture.whenStable();

    expect(createDoctor).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      username: 'doctor1',
      password: 'secure-doctor-password',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/admin/doctors'], {
      state: { successMessage: 'Doctor Ada Lovelace was created.' },
    });

    it('offers country flags and calling codes for doctor phone numbers', () => {
      const unitedStates = component.phoneCountries.find((country) => country.code === 'US');

      expect(unitedStates?.flag).toBe('🇺🇸');
      expect(unitedStates?.callingCode).toBe('+1');
    });
  });
});
