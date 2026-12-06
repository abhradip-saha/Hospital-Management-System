import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let component: HomeComponent;
  let fixture: ComponentFixture<HomeComponent>;
  let authService: { logout: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    authService = { logout: vi.fn() };
    await TestBed.configureTestingModule({
      declarations: [HomeComponent, StaffNavbarComponent],
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: authService },
        {
          provide: AuthSessionService,
          useValue: {
            isAuthenticated: vi.fn(() => false),
            getRole: vi.fn(() => 'ADMIN'),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows staff login when signed out', () => {
    expect(fixture.nativeElement.textContent).toContain('Login');
    expect(fixture.nativeElement.textContent).not.toContain('Staff Login');
    expect(fixture.nativeElement.textContent).not.toContain('Logout');
    expect(fixture.nativeElement.querySelector('a[routerLink="/patient-signup"]')).toBeNull();
  });

  it('shows the dashboard and logout controls when signed in', () => {
    component.isAuthenticated.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Doctor directory');
    expect(fixture.nativeElement.textContent).toContain('Appointments');
    expect(fixture.nativeElement.textContent).toContain('Medicines');
    expect(fixture.nativeElement.textContent).toContain('Patients');
    expect(fixture.nativeElement.textContent).toContain('Logout');
    expect(fixture.nativeElement.textContent).not.toContain('Staff Login');
    expect(fixture.nativeElement.textContent).not.toContain('Dashboard');

    (fixture.nativeElement.querySelector('button.btn-danger') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(authService.logout).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain('Login');
    expect(fixture.nativeElement.textContent).not.toContain('Staff Login');
    expect(fixture.nativeElement.textContent).not.toContain('Logout');
  });
});
