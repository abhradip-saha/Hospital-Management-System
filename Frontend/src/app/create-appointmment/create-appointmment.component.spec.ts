import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { CreateAppointmmentComponent } from './create-appointmment.component';
import { AppointmentService } from '../service/appointment.service';
import { AppointmentClass } from '../class/appointment.class';
import { DoctorDirectoryService } from '../service/doctor-directory.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';

describe('CreateAppointmmentComponent', () => {
  let component: CreateAppointmmentComponent;
  let fixture: ComponentFixture<CreateAppointmmentComponent>;
  let createAppointment: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const appointmentService = {
      createAppointment: vi.fn(() => of(new AppointmentClass())),
      getAppointmentById: vi.fn(() => of(new AppointmentClass())),
      updateAppointment: vi.fn(() => of(new AppointmentClass())),
    };
    createAppointment = appointmentService.createAppointment;
    navigate = vi.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      declarations: [CreateAppointmmentComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AppointmentService, useValue: appointmentService },
        {
          provide: DoctorDirectoryService,
          useValue: {
            getDoctors: vi.fn(() => of([{
              id: 'doctor-id',
              firstName: 'Ada',
              lastName: 'Lovelace',
              specialization: 'Cardiology',
            }])),
          },
        },
        { provide: AuthSessionService, useValue: { getRole: () => 'ADMIN' } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: () => null },
            },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateAppointmmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('creates an appointment with the selected country number normalized to E.164', () => {
    component.appointment.name = 'Taylor';
    component.appointment.age = 35;
    component.appointment.symptoms = 'Headache';
    component.appointment.prescription = 'Medication';
    component.appointment.phoneNumber = '9876543210';
    component.appointment.dosageInstructions = 'Once daily';
    component.appointment.fees = 25.5;
    component.appointment.urgency = 'medium';
    component.appointment.doctorId = 'doctor-id';
    component.appointment.appointmentDate = '2026-12-05';

    component.saveAppointment();

    expect(createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({
        phoneNumber: '+919876543210',
        prescription: 'Medication',
        dosageInstructions: 'Once daily',
        fees: 25.5,
        urgency: 'medium',
        doctorId: 'doctor-id',
        appointmentDate: '2026-12-05',
      }),
    );
    expect(navigate).toHaveBeenCalledWith(['/appointmentlist']);
  });

  it('rejects a phone number that does not match the selected country', () => {
    component.phoneCountry = 'US';
    component.appointment.phoneNumber = '+919876543210';

    component.saveAppointment();

    expect(createAppointment).not.toHaveBeenCalled();
    expect(component.phoneNumberError).toContain('United States');
  });

  it('creates the component', () => {
    expect(component).toBeTruthy();
  });

  it('shows the server conflict message when appointment creation returns 409', () => {
    createAppointment.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Appointment record conflicts with an existing record.' },
    })));
    component.appointment.name = 'Taylor';
    component.appointment.age = 35;
    component.appointment.symptoms = 'Headache';
    component.appointment.prescription = 'Medication';
    component.appointment.phoneNumber = '9876543210';
    component.appointment.dosageInstructions = 'Once daily';
    component.appointment.fees = 25.5;
    component.appointment.urgency = 'medium';
    component.appointment.doctorId = 'doctor-id';
    component.appointment.appointmentDate = '2026-12-05';

    component.saveAppointment();

    expect(component.errorMessage).toBe('Appointment record conflicts with an existing record.');
  });

  it('keeps the update button disabled until the appointment form changes', () => {
    component.isEditMode = true;
    component.appointmentLoaded = true;
    component.appointment.name = 'Taylor';
    component.appointment.age = 35;
    component.appointment.symptoms = 'Headache';
    component.appointment.prescription = 'Medication';
    component.appointment.phoneNumber = '+919876543210';
    component.appointment.dosageInstructions = 'Once daily';
    component.appointment.fees = 25.5;
    component.appointment.urgency = 'medium';
    component.appointment.doctorId = 'doctor-id';
    component.appointment.appointmentDate = '2026-12-05';
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
    expect(submitButton.classList.contains('btn-primary')).toBe(true);

    const nameInput = fixture.nativeElement.querySelector('#name') as HTMLInputElement;
    nameInput.value = 'Taylor Smith';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
  });

  it('requires dosage instructions, fees, and urgency on the appointment form', () => {
    const dosageInput = fixture.nativeElement.querySelector('#dosageInstructions') as HTMLInputElement;
    const prescriptionInput = fixture.nativeElement.querySelector('#prescription') as HTMLInputElement;
    const doctorSelect = fixture.nativeElement.querySelector('#doctorId') as HTMLSelectElement;
    const dateInput = fixture.nativeElement.querySelector('#appointmentDate') as HTMLInputElement;
    const feesInput = fixture.nativeElement.querySelector('#fees') as HTMLInputElement;
    const urgencySelect = fixture.nativeElement.querySelector('#urgency') as HTMLSelectElement;

    expect(dosageInput.required).toBe(true);
    expect(prescriptionInput.required).toBe(true);
    expect(doctorSelect.required).toBe(true);
    expect(dateInput.required).toBe(true);
    expect(feesInput.required).toBe(true);
    expect(urgencySelect.required).toBe(true);
  });
});
