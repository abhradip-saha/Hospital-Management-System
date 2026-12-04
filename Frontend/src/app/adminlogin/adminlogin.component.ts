import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DocauthService } from '../service/docauth.service';
import { AdminAuthService } from '../service/admin-auth.service';

@Component({
  selector: 'app-adminlogin.component',
  standalone: false,
  templateUrl: './adminlogin.component.html',
  styleUrl: '../doclogin/doclogin.component.css',
})
export class AdminloginComponent {
  adminUsername = '';
  adminPassword = '';

  constructor(
    private router: Router,
    private adminAuthService: AdminAuthService,
  ) {}

  checkLogin(): void {
    const isAuthenticated = this.adminAuthService.authenticate(
      this.adminUsername,
      this.adminPassword,
    );

    if (isAuthenticated) {
      this.router.navigate(['/admin']);
      return;
    }

    this.router.navigate(['/admin-login']);
    alert('Invalid Credentials');
  }
}
