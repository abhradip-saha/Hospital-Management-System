import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { CreateAppointmmentComponent } from './create-appointmment.component';
import { AppointmentService } from '../service/appointment.service';
import { AppointmentClass } from '../class/appointment.class';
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
    component.appointment.phoneNumber = '9876543210';

    component.saveAppointment();

    expect(createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({ phoneNumber: '+919876543210' }),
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
});
