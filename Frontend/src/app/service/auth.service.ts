import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession, AuthSessionService } from './auth-session.service';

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

  logout(): void {
    this.authSession.clear();
  }
}
