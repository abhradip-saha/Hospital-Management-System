import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { LoginComponent } from './doclogin.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let login: ReturnType<typeof vi.fn>;
  let forgotPassword: ReturnType<typeof vi.fn>;
  let requestPasswordResetOtp: ReturnType<typeof vi.fn>;
  let verifyPasswordResetOtp: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    const authService = {
      login: vi.fn(() => of({
        accessToken: 'token',
        tokenType: 'Bearer' as const,
        username: 'admin',
        role: 'ADMIN' as const,
        expiresAt: new Date().toISOString(),
      })),
      forgotPassword: vi.fn(() => of({ message: 'Password reset successfully.' })),
      requestPasswordResetOtp: vi.fn(() => of({
        message: 'If this is a valid account, an OTP would have been sent.',
      })),
      verifyPasswordResetOtp: vi.fn(() => of({ message: 'Password reset successfully.' })),
    };
    login = authService.login;
    forgotPassword = authService.forgotPassword;
    requestPasswordResetOtp = authService.requestPasswordResetOtp;
    verifyPasswordResetOtp = authService.verifyPasswordResetOtp;

    await TestBed.configureTestingModule({
      declarations: [LoginComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('routes an authenticated admin to the admin workspace', () => {
    component.username = 'admin';
    component.password = 'secret';

    component.login();

    expect(login).toHaveBeenCalledWith('admin', 'secret');
    expect(navigate).toHaveBeenCalledWith(['/admin']);
  });

  it('routes an authenticated doctor to the doctor workspace', () => {
    login.mockReturnValue(of({
      accessToken: 'token',
      tokenType: 'Bearer',
      username: 'doctor',
      role: 'DOCTOR',
      expiresAt: new Date().toISOString(),
    }));

    component.login();

    expect(navigate).toHaveBeenCalledWith(['/doctor']);
  });

  it('routes a patient login to the patient portal', () => {
    component.isPatientLogin = true;
    login.mockReturnValue(of({
      accessToken: 'token',
      tokenType: 'Bearer',
      username: 'patient',
      role: 'PATIENT',
      expiresAt: new Date().toISOString(),
    }));

    component.login();

    expect(navigate).toHaveBeenCalledWith(['/patient']);
  });

  it('routes a medicine profile to medicine management', () => {
    login.mockReturnValue(of({
      accessToken: 'token',
      tokenType: 'Bearer',
      username: 'medicine',
      role: 'MEDICINE',
      expiresAt: new Date().toISOString(),
    }));

    component.login();

    expect(navigate).toHaveBeenCalledWith(['/medicine/dashboard']);
  });

  it('toggles password visibility', () => {
    const passwordInput = fixture.nativeElement.querySelector('#password') as HTMLInputElement;
    const showButton = fixture.nativeElement.querySelector('[aria-label="Show password"]') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    showButton.click();
    fixture.detectChanges();

    expect(passwordInput.type).toBe('text');
    expect(fixture.nativeElement.querySelector('[aria-label="Hide password"]')).not.toBeNull();
  });

  it('opens the forgot-password form and resets a patient password', () => {
    component.isPatientLogin = true;
    component.openForgotPassword();
    component.resetIdentifier = 'patient1';
    component.resetOtp = '123456';
    component.otpRequested.set(true);
    component.resetNewPassword = 'new-patient-password';
    component.resetPasswordConfirmation = 'new-patient-password';

    component.submitPasswordReset();

    expect(verifyPasswordResetOtp).toHaveBeenCalledWith(
      'patient1',
      '123456',
      'new-patient-password',
      'PATIENT',
    );
    expect(component.resetSuccessMessage()).toBe('Password reset successfully.');
  });

  it('requires matching passwords for reset', () => {
    component.openForgotPassword();
    component.resetIdentifier = 'doctor1';
    component.resetNewPassword = 'new-doctor-password';
    component.resetPasswordConfirmation = 'different-password';

    component.submitPasswordReset();

    expect(forgotPassword).not.toHaveBeenCalled();
    expect(verifyPasswordResetOtp).not.toHaveBeenCalled();
    expect(component.errorMessage()).toBe('Passwords do not match.');
  });

  it('allows an employee to reset an admin password', () => {
    component.openForgotPassword();
    component.resetRole = 'ADMIN';
    component.resetIdentifier = 'admin';
    component.resetOtp = '123456';
    component.otpRequested.set(true);
    component.resetNewPassword = 'new-admin-password';
    component.resetPasswordConfirmation = 'new-admin-password';

    component.submitPasswordReset();

    expect(verifyPasswordResetOtp).toHaveBeenCalledWith(
      'admin',
      '123456',
      'new-admin-password',
      'ADMIN',
    );
  });

  it('requests an OTP and shows the generic valid-account message', () => {
    component.openForgotPassword();
    component.resetIdentifier = 'patient1';
    component.resetRole = 'PATIENT';

    component.requestPasswordResetOtp();

    expect(requestPasswordResetOtp).toHaveBeenCalledWith('patient1', 'PATIENT');
    expect(component.otpRequested()).toBe(true);
    expect(component.resetSuccessMessage()).toContain('If this is a valid account');
  });

  it('explains when OTP delivery is not configured', () => {
    requestPasswordResetOtp.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 503 })));
    component.openForgotPassword();
    component.resetIdentifier = 'patient1';

    component.requestPasswordResetOtp();

    expect(component.errorMessage()).toBe(
      'Password reset delivery is not configured. Please contact support.',
    );
    expect(component.otpRequested()).toBe(false);
  });

  it('shows a clear message for invalid credentials', async () => {
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    fixture.autoDetectChanges();

    component.login();
    await fixture.whenStable();

    expect(component.errorMessage()).toBe('Invalid username/email or password.');
    expect(component.isSubmitting()).toBe(false);
    expect(fixture.nativeElement.querySelector('.alert-danger')?.textContent)
      .toContain('Invalid username/email or password.');
  });

  it('stops waiting and shows an error when login does not respond', () => {
    login.mockReturnValue(NEVER);
    vi.useFakeTimers();

    try {
      component.login();
      vi.advanceTimersByTime(15_000);

      expect(component.errorMessage()).toBe('The sign-in request timed out. Check the server and try again.');
      expect(component.isSubmitting()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
