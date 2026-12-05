import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, Router, UrlTree } from '@angular/router';
import { AuthSessionService, UserRole } from './auth-session.service';

@Injectable({ providedIn: 'root' })
export class RoleGuardService implements CanActivate {
  constructor(
    private readonly authSession: AuthSessionService,
    private readonly router: Router,
  ) {}

  canActivate(route: ActivatedRouteSnapshot): boolean | UrlTree {
    if (!this.authSession.isAuthenticated()) {
      return this.router.parseUrl('/login');
    }

    const roles = route.data['roles'] as UserRole[] | undefined;
    if (roles && !this.authSession.hasAnyRole(roles)) {
      return this.router.parseUrl(this.authSession.getHomeRoute());
    }
    return true;
  }
}
