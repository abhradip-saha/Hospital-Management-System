import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { LoginComponent } from './doclogin.component';

describe('LoginComponent', () => {
  let fixture: ComponentFixture<LoginComponent>;
  let component: LoginComponent;
  let login: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    const authService = {
      login: vi.fn(() => of({
        accessToken: 'token',
        tokenType: 'Bearer' as const,
        username: 'admin',
        role: 'ADMIN' as const,
        expiresAt: new Date().toISOString(),
      })),
    };
    login = authService.login;

    await TestBed.configureTestingModule({
      declarations: [LoginComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('routes an authenticated admin to the admin workspace', () => {
    component.username = 'admin';
    component.password = 'secret';

    component.login();

    expect(login).toHaveBeenCalledWith('admin', 'secret');
    expect(navigate).toHaveBeenCalledWith(['/admin']);
  });

  it('routes an authenticated doctor to the doctor workspace', () => {
    login.mockReturnValue(of({
      accessToken: 'token',
      tokenType: 'Bearer',
      username: 'doctor',
      role: 'DOCTOR',
      expiresAt: new Date().toISOString(),
    }));

    component.login();

    expect(navigate).toHaveBeenCalledWith(['/doctor']);
  });

  it('shows a clear message for invalid credentials', () => {
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));

    component.login();

    expect(component.errorMessage).toBe('Invalid username or password.');
  });
});
