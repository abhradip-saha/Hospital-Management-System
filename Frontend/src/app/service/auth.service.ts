import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession, AuthSessionService } from './auth-session.service';

export interface DoctorAccountRequest {
  username: string;
  password: string;
}

export interface DoctorAccountResponse {
  username: string;
  role: 'DOCTOR';
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly authUrl = `${environment.apiBaseUrl}/auth`;
  private readonly adminUrl = `${environment.apiBaseUrl}/admin`;

  constructor(
    private readonly http: HttpClient,
    private readonly authSession: AuthSessionService,
  ) {}

  login(username: string, password: string): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${this.authUrl}/login`, { username, password })
      .pipe(tap((session) => this.authSession.save(session)));
  }

  createDoctorAccount(request: DoctorAccountRequest): Observable<DoctorAccountResponse> {
    return this.http.post<DoctorAccountResponse>(`${this.adminUrl}/doctors`, request);
  }

  logout(): void {
    this.authSession.clear();
  }
}
