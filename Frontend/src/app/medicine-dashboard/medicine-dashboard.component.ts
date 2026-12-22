import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { MedicineSalesDashboard, MedicineSalesService } from '../service/medicine-sales.service';

@Component({
  selector: 'app-medicine-dashboard',
  standalone: false,
  templateUrl: './medicine-dashboard.component.html',
})
export class MedicineDashboardComponent {
  dashboard: MedicineSalesDashboard | null = null;
  isLoading = false;
  errorMessage = '';

  constructor(
    private readonly salesService: MedicineSalesService,
    private readonly authService: AuthService,
    private readonly authSession: AuthSessionService,
    private readonly router: Router,
  ) {}

  get isAdmin(): boolean {
    return this.authSession.getRole() === 'ADMIN';
  }

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.salesService.getDashboard().subscribe({
      next: (dashboard) => {
        this.dashboard = dashboard;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load medicine dashboard:', error);
        this.errorMessage = error instanceof HttpErrorResponse && error.status === 403
          ? 'You do not have permission to view this dashboard.'
          : 'Unable to load the medicine dashboard. Please try again.';
        this.isLoading = false;
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/home']);
  }
}
