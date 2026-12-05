import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { PatientFormComponent } from './patient-form.component';

describe('PatientFormComponent', () => {
  const validPatient = () => Object.assign(new Patient(), {
    name: 'Taylor',
    age: 35,
    blood: 'O+',
    email: 'taylor@example.com',
    phoneNumber: '9876543210',
    username: 'taylor',
    prescription: 'Medication',
  });

  let fixture: ComponentFixture<PatientFormComponent>;
  let component: PatientFormComponent;
  let returnTo: string | null;
  let patientId: string | null;
  let navigate: ReturnType<typeof vi.fn>;
  let createPatient: ReturnType<typeof vi.fn>;
  let updatePatient: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    returnTo = null;
    patientId = null;
    navigate = vi.fn().mockResolvedValue(true);
    const patientService = {
      createPatient: vi.fn(() => of(new Patient())),
      getPatientById: vi.fn(() => of(validPatient())),
      updatePatient: vi.fn(() => of(new Patient())),
    };
    createPatient = patientService.createPatient;
    updatePatient = patientService.updatePatient;

    await TestBed.configureTestingModule({
      declarations: [PatientFormComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        {
          provide: PatientService,
          useValue: patientService,
        },
        { provide: AuthSessionService, useValue: { getRole: () => 'ADMIN' } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: () => patientId },
              queryParamMap: {
                get: (name: string) => name === 'returnTo' ? returnTo : null,
              },
            },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientFormComponent);
    component = fixture.componentInstance;
    component.patient = validPatient();
  });

  it('returns to the doctor dashboard after creating a patient from there', () => {
    returnTo = '/doctor';
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(navigate).toHaveBeenCalledWith(['/doctor']);
  });

  it('returns to the admin dashboard when no return destination is provided', () => {
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(navigate).toHaveBeenCalledWith(['/admin']);
  });

  it('does not report a missing patient when creation returns 404', () => {
    createPatient.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(component.errorMessage).toBe('The patient creation endpoint was not found.');
    expect(component.isSaving).toBe(false);
  });

  it('shows the server conflict message when patient creation returns 409', () => {
    createPatient.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Patient record conflicts with an existing record.' },
    })));
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(component.errorMessage).toBe('Patient record conflicts with an existing record.');
  });

  it('shows the server conflict message when patient update returns 409', () => {
    patientId = '550e8400-e29b-41d4-a716-446655440000';
    updatePatient.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Patient record conflicts with an existing record.' },
    })));
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(component.errorMessage).toBe('Patient record conflicts with an existing record.');
  });

  it('reports a missing patient when an update returns 404', () => {
    patientId = '550e8400-e29b-41d4-a716-446655440000';
    updatePatient.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(updatePatient).toHaveBeenCalledWith(patientId, component.patient);
    expect(component.errorMessage).toBe('Patient not found.');
    expect(component.isSaving).toBe(false);
  });

  it('keeps the update button disabled until the patient form changes', async () => {
    patientId = '550e8400-e29b-41d4-a716-446655440000';
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
    expect(submitButton.classList.contains('btn-primary')).toBe(true);

    const nameInput = fixture.nativeElement.querySelector('#name') as HTMLInputElement;
    nameInput.value = 'Taylor';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
  });

  it('keeps patient email optional while requiring username and phone', async () => {
    fixture.detectChanges();

    const emailInput = fixture.nativeElement.querySelector('#email') as HTMLInputElement;
    const usernameInput = fixture.nativeElement.querySelector('#username') as HTMLInputElement;
    const phoneInput = fixture.nativeElement.querySelector('#phoneNumber') as HTMLInputElement;

    expect(emailInput.required).toBe(false);
    expect(usernameInput.required).toBe(true);
    expect(phoneInput.required).toBe(true);

    emailInput.value = 'invalid-email';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(emailInput.validity.typeMismatch).toBe(true);
    expect(component.patient.email).toBe('invalid-email');
    expect(fixture.nativeElement.textContent).toContain('Enter a valid email address.');
  });

  it('reports navigation rejection after a successful save', async () => {
    navigate.mockRejectedValue(new Error('Navigation failed'));
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(component.errorMessage).toBe(
      'Patient saved, but could not navigate back to the dashboard.',
    );
    component.savePatient();
    expect(createPatient).toHaveBeenCalledTimes(1);
  });

  it('reports cancelled navigation after a successful save', async () => {
    navigate.mockResolvedValue(false);
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(component.errorMessage).toBe(
      'Patient saved, but navigation back to the dashboard was cancelled.',
    );
  });

  it('handles a synchronous navigation error after a successful save', () => {
    navigate.mockImplementation(() => {
      throw new Error('Navigation failed');
    });
    fixture.detectChanges();
    component.patient = validPatient();

    component.savePatient();

    expect(component.errorMessage).toBe(
      'Patient saved, but could not navigate back to the dashboard.',
    );
  });
});
