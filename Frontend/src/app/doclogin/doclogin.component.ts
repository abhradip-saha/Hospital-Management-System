import { Component } from '@angular/core';
import { Router } from '@angular/router';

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
  
  constructor(private router: Router) {}

  checkLogin() {
    if(this.username === 'abhradip' && this.password === 'abhradip') {
      sessionStorage.setItem('username', this.username);
      alert('Login Successful');
      this.inValidLogin=false;
      this.router.navigate(['/doctor']);
      return true;
    } else {
      alert('Invalid Credentials');
      this.inValidLogin=true;
      this.router.navigate(['/doclogin']);
      return false;
    }
  }
}
