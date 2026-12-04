import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AdminAuthService } from './admin-auth.service';

@Injectable({
  providedIn: 'root',
})
export class AdminauthguardService implements CanActivate {

  constructor(private adminAuthService: AdminAuthService, private router: Router) {}

  canActivate(){
    if (this.adminAuthService.isUserLoggedIn()) {
      return true;
    } else {
      this.router.navigate(['/admin-login']);
      return false;
    }
  }

}
