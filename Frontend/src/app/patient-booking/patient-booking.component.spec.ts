import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Patient } from '../class/patient.class';
import { AppointmentClass } from '../class/appointment.class';
import { AppointmentService } from '../service/appointment.service';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryService } from '../service/doctor-directory.service';
import { PatientService } from '../service/patient.service';
import { PatientBookingComponent } from './patient-booking.component';

describe('PatientBookingComponent', () => {
  let fixture: ComponentFixture<PatientBookingComponent>;
  let bookAppointment: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const patient = new Patient();
    patient.name = 'Casey Patient';
    patient.age = 32;
    patient.phoneNumber = '+14155552671';
    patient.blood = 'O+';
    bookAppointment = vi.fn(() => of(new AppointmentClass()));

    await TestBed.configureTestingModule({
      declarations: [PatientBookingComponent],
      imports: [CommonModule, FormsModule, RouterModule.forRoot([])],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: PatientService, useValue: { getMyProfile: () => of(patient) } },
        {
          provide: DoctorDirectoryService,
          useValue: {
            getDoctors: () => of([{
              id: 'doctor-1',
              firstName: 'Ada',
              lastName: 'Lovelace',
              specialization: 'Cardiology',
              doctorFee: 100,
            }]),
          },
        },
        { provide: AppointmentService, useValue: { bookAppointment } },
        { provide: AuthService, useValue: { logout: () => undefined } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientBookingComponent);
    fixture.detectChanges();
    fixture.componentInstance.doctorId = 'doctor-1';
    fixture.detectChanges();
  });

  it('prefills editable attendee details and keeps only the doctor fee disabled', () => {
    for (const selector of ['#patient-name', '#patient-age', '#patient-phone']) {
      const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
      expect(input.disabled).toBe(false);
    }

    expect((fixture.nativeElement.querySelector('#patient-name') as HTMLInputElement).value).toBe('Casey Patient');
    expect((fixture.nativeElement.querySelector('#patient-age') as HTMLInputElement).value).toBe('32');
    expect((fixture.nativeElement.querySelector('#patient-phone') as HTMLInputElement).value).toBe('+14155552671');
    const bloodSelect = fixture.nativeElement.querySelector('#blood') as HTMLSelectElement;
    expect(bloodSelect.value).toBe('');
    expect(bloodSelect.required).toBe(true);
    expect((fixture.nativeElement.querySelector('#doctor-fee') as HTMLInputElement).disabled).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Cancel');
  });

  it('submits the supplied attendee details and blood group', () => {
    const component = fixture.componentInstance;
    component.patientName = 'Jordan Patient';
    component.patientAge = 18;
    component.patientPhoneNumber = '+14155552672';
    component.blood = 'AB+';
    component.symptoms = 'Headache';
    component.urgency = 'medium';
    component.appointmentDate = '2099-01-05';

    component.bookAppointment();

    expect(bookAppointment).toHaveBeenCalledWith({
      doctorId: 'doctor-1',
      name: 'Jordan Patient',
      age: 18,
      blood: 'AB+',
      phoneNumber: '+14155552672',
      symptoms: 'Headache',
      urgency: 'medium',
      appointmentDate: '2099-01-05',
    });
  });
});
