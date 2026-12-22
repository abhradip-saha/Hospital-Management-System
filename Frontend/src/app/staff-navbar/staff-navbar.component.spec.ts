import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { vi } from 'vitest';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from './staff-navbar.component';

describe('StaffNavbarComponent', () => {
  let fixture: ComponentFixture<StaffNavbarComponent>;
  let role: 'ADMIN' | 'DOCTOR' | 'PATIENT' | 'MEDICINE';

  beforeEach(async () => {
    role = 'ADMIN';

    await TestBed.configureTestingModule({
      declarations: [StaffNavbarComponent],
      imports: [RouterModule.forRoot([])],
      providers: [{
        provide: AuthSessionService,
        useValue: { getRole: vi.fn(() => role) },
      }],
    }).compileComponents();

    fixture = TestBed.createComponent(StaffNavbarComponent);
  });

  it('shows all admin destinations and a responsive menu', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Patients');
    expect(fixture.nativeElement.textContent).toContain('Appointments');
    expect(fixture.nativeElement.textContent).toContain('Medicines');
    expect(fixture.nativeElement.textContent).not.toContain('Medicine dashboard');
    expect(fixture.nativeElement.textContent).not.toContain('Medicine sales');
    expect(fixture.nativeElement.textContent).toContain('Doctor directory');
    expect(fixture.nativeElement.querySelector('.navbar-toggler')?.getAttribute('aria-controls'))
      .toBe('staffNavigation');
  });

  it('shows the doctor profile as the dashboard and hides patient management links', () => {
    role = 'DOCTOR';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('My Profile');
    expect(fixture.nativeElement.textContent).not.toContain('Patients');
    expect(fixture.nativeElement.textContent).toContain('My Appointments');
    expect(fixture.nativeElement.textContent).toContain('Medicines');
    expect(fixture.nativeElement.textContent).not.toContain('Doctor directory');
    expect(fixture.componentInstance.navigationItems).toContainEqual({
      label: 'My Profile',
      path: '/doctor',
    });
  });

  it('shows separate profile and doctor directory destinations to patients', () => {
    role = 'PATIENT';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('My profile');
    expect(fixture.nativeElement.textContent).toContain('Doctor directory');
    expect(fixture.componentInstance.navigationItems).toContainEqual({
      label: 'Doctor directory',
      path: '/patient/doctors',
    });
  });

  it('shows the original medicine workspace navigation for the medicine profile', () => {
    role = 'MEDICINE';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Dashboard');
    expect(fixture.nativeElement.textContent).toContain('Medicines');
    expect(fixture.nativeElement.textContent).toContain('Medicine sales');
    expect(fixture.nativeElement.textContent).not.toContain('Appointments');
    expect(fixture.nativeElement.textContent).not.toContain('Patients');
    expect(fixture.componentInstance.navigationItems).toEqual([
      { label: 'Dashboard', path: '/medicine/dashboard' },
      { label: 'Medicines', path: '/medicine' },
      { label: 'Medicine sales', path: '/medicine/sales' },
    ]);
  });
});
