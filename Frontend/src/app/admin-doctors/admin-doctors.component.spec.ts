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
  let updateDoctor: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const doctorService = {
      createDoctor: vi.fn(),
      getDoctor: vi.fn(),
      updateDoctor: vi.fn(),
    };
    createDoctor = doctorService.createDoctor;
    updateDoctor = doctorService.updateDoctor;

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
    component.doctorFee = 125;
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

  it('shows email format feedback as soon as an invalid address is entered', async () => {
    const emailInput = fixture.nativeElement.querySelector('#doctor-email') as HTMLInputElement;
    emailInput.value = 'not-an-email';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(emailInput.classList.contains('is-invalid')).toBe(true);
    expect(fixture.nativeElement.querySelector('#doctor-email-error')?.textContent)
      .toContain('Enter a valid email address.');

    emailInput.value = 'ada@example.com';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(emailInput.classList.contains('is-invalid')).toBe(false);
    expect(fixture.nativeElement.querySelector('#doctor-email-error')).toBeNull();
  });

  it('requires 8 password characters and accepts a valid 8-character password', async () => {
    const passwordInput = fixture.nativeElement.querySelector('#doctor-password') as HTMLInputElement;

    passwordInput.value = 'Abcd123';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(passwordInput.classList.contains('is-invalid')).toBe(true);
    expect(fixture.nativeElement.querySelector('#doctor-password-error')?.textContent)
      .toContain('Password must contain at least 8 characters.');

    passwordInput.value = 'Abcd1234';
    passwordInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(passwordInput.classList.contains('is-invalid')).toBe(false);
    expect(fixture.nativeElement.querySelector('#doctor-password-error')).toBeNull();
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

    component.saveDoctor();
    await fixture.whenStable();

    expect(component.errorMessage()).toContain('username: Username format is invalid.');
    expect(component.isSubmitting()).toBe(false);
    expect(fixture.nativeElement.querySelector('.alert-danger')?.textContent)
      .toContain('Username format is invalid.');
  });

  it('explains that doctor management requires an administrator session', async () => {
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

    component.saveDoctor();
    await fixture.whenStable();

    expect(component.errorMessage()).toBe(
      'The server denied this request because your session does not have the ADMIN role. Sign out and sign in with an administrator account.',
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

    component.saveDoctor();
    await fixture.whenStable();

    expect(component.errorMessage()).toBe('Username is not unique.');
  });

  it('rejects a doctor fee of zero before sending the request', () => {
    component.age = 36;
    component.doctorFee = 0;

    component.saveDoctor();

    expect(createDoctor).not.toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Enter a doctor fee greater than zero.');
  });

  it('prefers the duplicate reason when the response status differs', async () => {
    createDoctor.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 403,
      error: { message: 'Username is not unique.' },
    })));
    component.firstName = 'Ada';
    component.lastName = 'Lovelace';
    component.age = 36;
    component.specialization = 'Cardiology';
    component.email = 'ada@example.com';
    component.phoneCountry = 'US';
    component.phoneNumber = '4155552671';
    component.username = 'abhradip-saha';
    component.password = 'Abcd1234';

    component.saveDoctor();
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
      component.saveDoctor();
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
      doctorFee: 125,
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
    component.saveDoctor();
    await fixture.whenStable();

    expect(createDoctor).toHaveBeenCalledWith({
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      doctorFee: 125,
      username: 'doctor1',
      password: 'secure-doctor-password',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/admin/doctors'], {
      state: { successMessage: 'Doctor Ada Lovelace was created.' },
    });
  });

  it('updates the doctor profile without sending a password', async () => {
    updateDoctor.mockReturnValue(of({
      id: 'doctor-id',
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      doctorFee: 125,
      username: 'doctor1',
    }));
    component.isEditMode = true;
    component.doctorId = 'doctor-id';
    component.doctorLoaded.set(true);
    component.firstName = 'Ada';
    component.lastName = 'Lovelace';
    component.age = 36;
    component.specialization = 'Cardiology';
    component.email = 'ada@example.com';
    component.phoneCountry = 'US';
    component.phoneNumber = '4155552671';
    component.username = 'doctor1';

    component.saveDoctor();
    await fixture.whenStable();

    expect(updateDoctor).toHaveBeenCalledWith('doctor-id', {
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      doctorFee: 125,
      username: 'doctor1',
    });
  });

  it('keeps the update button disabled until the edit form changes', async () => {
    component.isEditMode = true;
    component.doctorLoaded.set(true);
    component.firstName = 'Ada';
    component.lastName = 'Lovelace';
    component.age = 36;
    component.specialization = 'Cardiology';
    component.email = 'ada@example.com';
    component.phoneCountry = 'US';
    component.phoneNumber = '4155552671';
    component.username = 'doctor1';
    fixture.detectChanges();
    await fixture.whenStable();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);

    const firstNameInput = fixture.nativeElement.querySelector('#doctor-first-name') as HTMLInputElement;
    firstNameInput.value = 'Ada Augusta';
    firstNameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
  });

  it('does not show a password field while editing a doctor', () => {
    component.isEditMode = true;
    component.doctorLoaded.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#doctor-password')).toBeNull();
  });

  it('offers country flags and calling codes for doctor phone numbers', () => {
    const unitedStates = component.phoneCountries.find((country) => country.code === 'US');

    expect(unitedStates?.flag).toBe('🇺🇸');
    expect(unitedStates?.callingCode).toBe('+1');
  });
});
