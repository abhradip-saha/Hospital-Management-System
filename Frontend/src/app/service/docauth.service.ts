import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class DocauthService {
  constructor() {}

  authenticate(username: string, password: string): boolean {
    if(username === 'abhradip' && password === 'abhradip') {
      sessionStorage.setItem('username',  username);
      return true;
    } else {
      return false;
    }
  }

  isUserLoggedIn(){
    console.log("Doctor Logged In: ")
    let user = sessionStorage.getItem('username')
    return user !== null;
  }

  logout() {
    console.log("Logging out doctor");
    sessionStorage.removeItem('username');
  }
}
