import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DocauthService } from '../service/docauth.service';

@Component({
  selector: 'app-adminlogin.component',
  standalone: false,
  templateUrl: './adminlogin.component.html',
  styleUrl: '../doclogin/doclogin.component.css',
})
export class AdminloginComponent {
  username = '';
  password = '';

  constructor(
    private router: Router,
    private docauthService: DocauthService,
  ) {}

  checkLogin(): void {
    const isAuthenticated = this.docauthService.authenticate(
      this.username,
      this.password,
    );

    if (isAuthenticated) {
      this.router.navigate(['/admin']);
      return;
    }

    this.router.navigate(['/adlogin']);
    alert('Invalid Credentials');
  }
}
