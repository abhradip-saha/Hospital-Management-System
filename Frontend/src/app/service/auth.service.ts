import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession, AuthSessionService } from './auth-session.service';
import { Patient } from '../class/patient.class';

export interface PatientSignupRequest extends Patient {
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authUrl = `${environment.apiBaseUrl}/auth`;

  constructor(
    private readonly http: HttpClient,
    private readonly authSession: AuthSessionService,
  ) {}

  login(username: string, password: string): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${this.authUrl}/login`, { username, password })
      .pipe(tap((session) => this.authSession.save(session)));
  }

  registerPatient(request: PatientSignupRequest): Observable<Patient> {
    return this.http.post<Patient>(`${this.authUrl}/patient-signup`, request);
  }

  forgotPassword(
    usernameOrEmail: string,
    newPassword: string,
    role: 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'MEDICINE',
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.authUrl}/forgot-password`, {
      usernameOrEmail,
      newPassword,
      role,
    });
  }

  requestPasswordResetOtp(
    usernameOrEmail: string,
    role: 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'MEDICINE',
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.authUrl}/forgot-password/request-otp`, {
      usernameOrEmail,
      role,
    });
  }

  verifyPasswordResetOtp(
    usernameOrEmail: string,
    otp: string,
    newPassword: string,
    role: 'PATIENT' | 'DOCTOR' | 'ADMIN' | 'MEDICINE',
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.authUrl}/forgot-password/verify-otp`, {
      usernameOrEmail,
      otp,
      newPassword,
      role,
    });
  }

  logout(): void {
    this.authSession.clear();
  }
}
