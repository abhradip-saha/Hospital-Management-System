import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { AuthSessionService } from './auth-session.service';
import { RoleGuardService } from './role-guard.service';

@Component({ template: '' })
class RoleGuardProbeComponent {}

describe('RoleGuardService', () => {
  let session: AuthSessionService;
  let router: Router;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [
        RoleGuardProbeComponent,
        RouterModule.forRoot([
          {
            path: 'admin-probe',
            component: RoleGuardProbeComponent,
            canActivate: [RoleGuardService],
            data: { roles: ['ADMIN'] },
          },
          {
            path: 'clinical-probe',
            component: RoleGuardProbeComponent,
            canActivate: [RoleGuardService],
            data: { roles: ['ADMIN', 'DOCTOR'] },
          },
          {
            path: 'patient-probe',
            component: RoleGuardProbeComponent,
            canActivate: [RoleGuardService],
            data: { roles: ['PATIENT'] },
          },
          { path: 'admin', component: RoleGuardProbeComponent },
          { path: 'doctor', component: RoleGuardProbeComponent },
          { path: 'patient', component: RoleGuardProbeComponent },
          { path: 'login', component: RoleGuardProbeComponent },
        ]),
      ],
    }).compileComponents();
    session = TestBed.inject(AuthSessionService);
    router = TestBed.inject(Router);
  });

  it('sends an unauthenticated user to the unified login', async () => {
    await router.navigateByUrl('/admin-probe');

    expect(router.url).toBe('/login');
  });

  it('keeps doctors out of admin-only pages', async () => {
    session.save({
      accessToken: 'doctor-token',
      tokenType: 'Bearer',
      username: 'doctor',
      role: 'DOCTOR',
      expiresAt: new Date().toISOString(),
    });

    await router.navigateByUrl('/admin-probe');

    expect(router.url).toBe('/doctor');
  });

  it('allows doctors into clinical pages', async () => {
    session.save({
      accessToken: 'doctor-token',
      tokenType: 'Bearer',
      username: 'doctor',
      role: 'DOCTOR',
      expiresAt: new Date().toISOString(),
    });

    await router.navigateByUrl('/clinical-probe');

    expect(router.url).toBe('/clinical-probe');
  });

  it('allows patients into their portal', async () => {
    session.save({
      accessToken: 'patient-token',
      tokenType: 'Bearer',
      username: 'patient',
      role: 'PATIENT',
      expiresAt: new Date().toISOString(),
    });

    await router.navigateByUrl('/patient-probe');

    expect(router.url).toBe('/patient-probe');
  });
});
