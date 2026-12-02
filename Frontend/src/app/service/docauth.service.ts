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
}
