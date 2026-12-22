import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, provideRouter, Router, RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Patient } from '../class/patient.class';
import { AuthService } from '../service/auth.service';
import { PatientSignupComponent } from './patient-signup.component';

describe('PatientSignupComponent', () => {
  let fixture: ComponentFixture<PatientSignupComponent>;
  let component: PatientSignupComponent;
  let registerPatient: ReturnType<typeof vi.fn>;
  let router: Router;
  const activatedRoute = { snapshot: { data: { accountType: 'employee' } } };

  beforeEach(async () => {
    registerPatient = vi.fn(() => of(new Patient()));

    await TestBed.configureTestingModule({
      declarations: [PatientSignupComponent],
      imports: [FormsModule, RouterModule],
      providers: [
        { provide: AuthService, useValue: { registerPatient } },
        { provide: ActivatedRoute, useValue: activatedRoute },
        provideRouter([]),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(PatientSignupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function setField(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement | HTMLSelectElement;
    input.value = value;
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    fixture.detectChanges();
  }

  function fillRequiredFields(email: string): void {
    setField('#patient-name', 'Casey Patient');
    setField('#patient-email', email);
    setField('#patient-phone-country', 'US');
    setField('#patient-phone', '4155552671');
    setField('#patient-age', '32');
    setField('#patient-blood', 'O+');
    setField('#patient-username', 'casey.patient');
    setField('#patient-password', 'patient-password');
  }

  function submitForm(): void {
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  it('allows invalid submissions to display validation messages without registering', () => {
    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    const emailInput = fixture.nativeElement.querySelector('#patient-email') as HTMLInputElement;

    expect(submitButton.disabled).toBe(false);
    expect(emailInput.required).toBe(true);
    submitForm();

    expect(registerPatient).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelectorAll('.invalid-feedback').length).toBeGreaterThan(0);
    expect(fixture.nativeElement.querySelector('#patient-email-error')?.textContent)
      .toContain('Email is required.');
    expect(submitButton.disabled).toBe(false);
  });

  it('shows the existing-account login link below the form instead of in the navbar', () => {
    expect(fixture.nativeElement.querySelector('nav a[routerLink="/patient-login"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('form a[routerLink="/patient-login"]')?.textContent)
      .toContain('Log in');
    expect(fixture.nativeElement.querySelector('form')?.textContent)
      .toContain('Already have an account?');
  });

  it('uses a username pattern valid with the browser v-flag regex syntax', () => {
    const usernameInput = fixture.nativeElement.querySelector('#patient-username') as HTMLInputElement;
    const pattern = new RegExp(`^(?:${usernameInput.pattern})$`, 'v');

    expect(() => new RegExp(usernameInput.pattern, 'v')).not.toThrow();
    expect(pattern.test('casey.patient')).toBe(true);
    expect(pattern.test('casey patient')).toBe(false);
  });

  it('rejects invalid email addresses and submits a country-normalized phone number', () => {
    fillRequiredFields('not-an-email');
    submitForm();

    expect(registerPatient).not.toHaveBeenCalled();

    setField('#patient-email', 'casey@example.com');
    submitForm();

    expect(registerPatient).toHaveBeenCalledWith(expect.objectContaining({
      email: 'casey@example.com',
      phoneNumber: '+14155552671',
      age: 32,
    }));
    expect(router.navigate).toHaveBeenCalledWith(['/patient-login'], {
      state: { signupComplete: true },
    });
  });

  it('keeps a ten-digit phone number as a normalized string separate from age', () => {
    fillRequiredFields('casey@example.com');
    setField('#patient-phone-country', 'IN');
    setField('#patient-phone', '2222222222');
    submitForm();

    expect(registerPatient).toHaveBeenCalledWith(expect.objectContaining({
      phoneNumber: '+912222222222',
      age: 32,
    }));
  });

  it('shows a specific message when the email is already registered', () => {
    fillRequiredFields('casey@example.com');
    registerPatient.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Email is not unique.' },
    })));

    submitForm();

    expect(component.errorMessage)
      .toBe('That email is already in use. Use another email address.');
    expect(fixture.nativeElement.querySelector('.alert-danger')?.textContent)
      .toContain('That email is already in use.');
  });
});
