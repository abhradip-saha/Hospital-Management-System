import { Injectable } from '@angular/core';

export type UserRole = 'ADMIN' | 'DOCTOR';

export interface AuthSession {
  accessToken: string;
  tokenType: 'Bearer';
  username: string;
  role: UserRole;
  expiresAt: string;
}

@Injectable({ providedIn: 'root' })
export class AuthSessionService {
  private readonly tokenKey = 'hospital.accessToken';
  private readonly roleKey = 'hospital.role';

  getToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  getRole(): UserRole | null {
    const role = sessionStorage.getItem(this.roleKey);
    return role === 'ADMIN' || role === 'DOCTOR' ? role : null;
  }

  isAuthenticated(): boolean {
    return this.getToken() !== null && this.getRole() !== null;
  }

  hasAnyRole(roles: UserRole[]): boolean {
    const role = this.getRole();
    return role !== null && roles.includes(role);
  }

  getHomeRoute(): string {
    return this.getRole() === 'ADMIN' ? '/admin' : '/doctor';
  }

  save(session: AuthSession): void {
    sessionStorage.setItem(this.tokenKey, session.accessToken);
    sessionStorage.setItem(this.roleKey, session.role);
  }

  clear(): void {
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.roleKey);
  }
}
