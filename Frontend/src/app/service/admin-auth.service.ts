import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class AdminAuthService {
  authenticate(adminUsername: string, adminPassword: string): boolean {
    if(adminUsername === 'abhradip' && adminPassword === 'abhradip') {
      sessionStorage.setItem('username',  adminUsername);
      return true;
    } else {
      return false;
    }
  }
  isUserLoggedIn(){
    console.log("User Logged In: ")
    let user = sessionStorage.getItem('adminUsername')
    return user !== null;
  }

  logout() {
    console.log("Logging out user");
    sessionStorage.removeItem('adminUsername');
  }
}

