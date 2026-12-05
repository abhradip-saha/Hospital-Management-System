import { Component, signal } from '@angular/core';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';

@Component({
  selector: 'app-home.component',
  standalone: false,
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  readonly isAuthenticated = signal(false);

  constructor(
    private readonly authService: AuthService,
    authSession: AuthSessionService,
  ) {
    this.isAuthenticated.set(authSession.isAuthenticated());
  }

  logout(): void {
    this.authService.logout();
    this.isAuthenticated.set(false);
  }
}
