import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DocauthService } from '../service/docauth.service';

@Component({
  selector: 'app-doclogin.component',
  standalone: false,
  templateUrl: './doclogin.component.html',
  styleUrl: './doclogin.component.css',
})
export class DocloginComponent {
  username: string = '';  
  password: string = '';

  inValidLogin=false;
  
  constructor(private router: Router, private docauthService: DocauthService) {}

  checkLogin() {
    const isAuthenticated = this.docauthService.authenticate(this.username, this.password);
    if (isAuthenticated) {
      this.router.navigate(['/doctor']);
      alert('Login Successful');
      this.inValidLogin = false;
    }
    else {
      this.inValidLogin = true;
      this.router.navigate(['/doclogin']);
      alert('Invalid Credentials');
    }
  }
}
