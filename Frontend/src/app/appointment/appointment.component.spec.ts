import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { AppointmentService } from '../service/appointment.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { Appointment } from './appointment.component';
import { AppointmentClass } from '../class/appointment.class';

describe('Appointment', () => {
  let component: Appointment;
  let fixture: ComponentFixture<Appointment>;
  let getRole: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getRole = vi.fn(() => 'ADMIN');
    await TestBed.configureTestingModule({
      declarations: [Appointment, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole } },
        {
          provide: AppointmentService,
          useValue: {
            getAllAppointments: vi.fn(() => of([])),
            deleteAppointment: vi.fn(() => of({ deleted: true })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Appointment);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows only read-only appointments to doctors', () => {
    getRole.mockReturnValue('DOCTOR');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('My Appointments');
    expect(fixture.nativeElement.querySelector('a[routerLink="/create-appointment"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Update');
    expect(fixture.nativeElement.textContent).not.toContain('Delete');
    expect(fixture.nativeElement.textContent).toContain('No appointments are assigned to you.');
  });

  it('shows an empty state instead of an empty table for admins', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No appointments found.');
  });

  it('filters appointments by moved urgency and includes moved fields in search', () => {
    const appointment = Object.assign(new AppointmentClass(), {
      name: 'Taylor',
      age: 35,
      symptoms: 'Headache',
      phoneNumber: '+14155552671',
      dosageInstructions: 'Once daily',
      fees: 25.5,
      urgency: 'high',
    });
    component.appointments.set([appointment]);

    component.urgencyFilter.set('high');
    expect(component.filteredAppointments()).toEqual([appointment]);

    component.urgencyFilter.set('');
    component.searchTerm.set('once daily');
    expect(component.filteredAppointments()).toEqual([appointment]);
  });
});
