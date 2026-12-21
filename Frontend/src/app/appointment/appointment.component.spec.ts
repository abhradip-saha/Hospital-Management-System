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
  let deleteAppointment: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getRole = vi.fn(() => 'ADMIN');
    const appointmentService = {
      getAllAppointments: vi.fn(() => of([])),
      deleteAppointment: vi.fn(() => of({ deleted: true })),
    };
    deleteAppointment = appointmentService.deleteAppointment;
    await TestBed.configureTestingModule({
      declarations: [Appointment, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole } },
        { provide: AppointmentService, useValue: appointmentService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Appointment);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows an empty state and hides appointment creation from doctors', () => {
    getRole.mockReturnValue('DOCTOR');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('My Appointments');
    expect(fixture.nativeElement.querySelector('a[routerLink="/create-appointment"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Delete');
    expect(fixture.nativeElement.textContent).toContain('No appointments are assigned to you.');
  });

  it('shows doctor update but not delete for assigned appointments', () => {
    getRole.mockReturnValue('DOCTOR');
    component.appointments.set([Object.assign(new AppointmentClass(), {
      id: 'appointment-id',
      patientName: 'Taylor',
      appointmentDate: component.today,
      appointmentStatus: 'scheduled',
    })]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Update');
    expect(fixture.nativeElement.textContent).not.toContain('Delete');
    expect(fixture.nativeElement.textContent).toContain('scheduled');
  });

  it('blocks doctor appointment deletion even if the handler is called directly', () => {
    getRole.mockReturnValue('DOCTOR');

    component.deleteAppointment(Object.assign(new AppointmentClass(), {
      id: 'appointment-id',
      name: 'Taylor',
    }));

    expect(deleteAppointment).not.toHaveBeenCalled();
    expect(component.actionErrorMessage).toBe('Doctors cannot delete appointments.');
  });

  it('shows patient update and delete actions for their appointments', () => {
    getRole.mockReturnValue('PATIENT');
    const appointment = Object.assign(new AppointmentClass(), {
      id: 'appointment-id',
      name: 'Taylor Patient',
      patientName: 'Taylor',
      appointmentDate: component.today,
      appointmentStatus: 'pending',
    });
    component.appointments.set([appointment]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[routerLink="/patient/book-appointment"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Update');
    expect(fixture.nativeElement.textContent).toContain('Delete');

    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    (fixture.nativeElement.querySelector('table .btn-danger') as HTMLButtonElement).click();

    expect(confirm).toHaveBeenCalledWith(
      `Delete the appointment for Taylor Patient on ${component.today}?`,
    );
    expect(deleteAppointment).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it('shows a patient receipt with the 3% convenience fee', () => {
    getRole.mockReturnValue('PATIENT');
    const appointment = Object.assign(new AppointmentClass(), {
      id: 'appointment-id',
      name: 'Taylor Patient',
      doctorName: 'Ada Lovelace',
      appointmentDate: component.today,
      appointmentStatus: 'pending',
      appointmentToken: 12,
      fees: 100,
    });
    component.appointments.set([appointment]);
    fixture.detectChanges();

    const receiptButton = fixture.nativeElement.querySelector('.btn-outline-primary') as HTMLButtonElement;
    receiptButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Appointment payment receipt');
    expect(fixture.nativeElement.textContent).toContain('Convenience fee (3%)');
    expect(fixture.nativeElement.textContent).toContain('₹3.00');
    expect(fixture.nativeElement.textContent).toContain('₹103.00');
    expect(fixture.nativeElement.textContent).toContain('Print receipt');

    const closeButton = fixture.nativeElement.querySelector('.btn-close') as HTMLButtonElement;
    closeButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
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
      appointmentDate: component.today,
      appointmentStatus: 'scheduled',
    });
    component.appointments.set([appointment]);

    component.urgencyFilter.set('high');
    expect(component.filteredAppointments()).toEqual([appointment]);

    component.urgencyFilter.set('');
    component.searchTerm.set('once daily');
    expect(component.filteredAppointments()).toEqual([appointment]);
  });

  it('defaults the date filter to today and resets it to today when clearing filters', () => {
    expect(component.appointmentDateFilter()).toBe(component.today);

    component.appointmentDateFilter.set('2099-01-01');
    component.clearFilters();

    expect(component.appointmentDateFilter()).toBe(component.today);
  });

  it('shows all dates by default for patients and lets them clear a date filter', () => {
    getRole.mockReturnValue('PATIENT');
    component.ngOnInit();
    fixture.detectChanges();

    expect(component.appointmentDateFilter()).toBe('');
    expect(fixture.nativeElement.textContent).toContain('Clear date filter');
    expect((fixture.nativeElement.querySelector('#appointment-date-filter + button') as HTMLButtonElement).disabled)
      .toBe(true);

    component.appointmentDateFilter.set('2099-01-05');
    fixture.detectChanges();
    const clearButton = fixture.nativeElement.querySelector('#appointment-date-filter + button') as HTMLButtonElement;
    expect(clearButton.disabled).toBe(false);

    clearButton.click();
    expect(component.appointmentDateFilter()).toBe('');
  });
});
