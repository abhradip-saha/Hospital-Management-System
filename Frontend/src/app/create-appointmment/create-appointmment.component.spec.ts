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
import { PatientService } from '../service/patient.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';

describe('CreateAppointmmentComponent', () => {
  let component: CreateAppointmmentComponent;
  let fixture: ComponentFixture<CreateAppointmmentComponent>;
  let createAppointment: ReturnType<typeof vi.fn>;
  let updateAppointment: ReturnType<typeof vi.fn>;
  let getAppointmentById: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;
  let getRole: ReturnType<typeof vi.fn>;
  let getRouteId: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    getRole = vi.fn(() => 'ADMIN');
    getRouteId = vi.fn(() => null);
    const appointmentService = {
      createAppointment: vi.fn(() => of(new AppointmentClass())),
      getAppointmentById: vi.fn(() => of(new AppointmentClass())),
      updateAppointment: vi.fn(() => of(new AppointmentClass())),
    };
    createAppointment = appointmentService.createAppointment;
    getAppointmentById = appointmentService.getAppointmentById;
    updateAppointment = appointmentService.updateAppointment;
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
              doctorFee: 250,
            }])),
          },
        },
        {
          provide: PatientService,
          useValue: {
            getPatientList: vi.fn(() => of([
              {
                id: 'patient-id',
                name: 'Taylor',
                age: 35,
                blood: 'O+',
                email: null,
                phoneNumber: '+919876543210',
                username: 'taylor',
              },
              {
                id: 'patient-two',
                name: 'Jordan',
                age: 42,
                blood: 'A+',
                email: null,
                phoneNumber: '+14155552672',
                username: 'jordan',
              },
            ])),
          },
        },
        { provide: AuthSessionService, useValue: { getRole } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: getRouteId },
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

  it('creates an appointment with a selected patient and doctor', () => {
    component.onPatientChange('patient-id');
    component.onDoctorChange('doctor-id');
    component.appointment.symptoms = 'Headache';
    component.appointment.dosageInstructions = 'Once daily';
    component.appointment.urgency = 'medium';
    component.appointment.appointmentDate = component.minAppointmentDate;

    component.saveAppointment();

    expect(createAppointment).toHaveBeenCalledWith(
      expect.objectContaining({
        phoneNumber: '+919876543210',
        dosageInstructions: 'Once daily',
        fees: 250,
        appointmentStatus: 'scheduled',
        urgency: 'medium',
        patientId: 'patient-id',
        doctorId: 'doctor-id',
        appointmentDate: component.minAppointmentDate,
      }),
    );
    expect(navigate).toHaveBeenCalledWith(['/appointmentlist']);
  });

  it('shows selected patient details as read-only', () => {
    getRole.mockReturnValue('DOCTOR');
    fixture.detectChanges();
    component.onPatientChange('patient-id');
    fixture.detectChanges();

    expect(component.appointment.patientName).toBe('Taylor');
    expect(component.appointment.age).toBe(35);
    expect(component.appointment.phoneNumber).toBe('+919876543210');
    expect((fixture.nativeElement.querySelector('#patientName') as HTMLInputElement).readOnly).toBe(true);
    expect((fixture.nativeElement.querySelector('#phoneNumber') as HTMLInputElement).readOnly).toBe(true);
  });

  it('creates the component', () => {
    expect(component).toBeTruthy();
  });

  it('shows the server conflict message when appointment creation returns 409', () => {
    createAppointment.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Appointment record conflicts with an existing record.' },
    })));
    component.onPatientChange('patient-id');
    component.onDoctorChange('doctor-id');
    component.appointment.symptoms = 'Headache';
    component.appointment.dosageInstructions = 'Once daily';
    component.appointment.urgency = 'medium';
    component.appointment.appointmentDate = component.minAppointmentDate;

    component.saveAppointment();

    expect(component.errorMessage).toBe('Appointment record conflicts with an existing record.');
  });

  it('keeps the update button disabled until the appointment form changes', () => {
    component.isEditMode = true;
    component.appointmentLoaded = true;
    component.onPatientChange('patient-id');
    component.appointment.patientId = 'patient-id';
    component.appointment.patientName = 'Taylor';
    component.appointment.name = 'Taylor';
    component.appointment.age = 35;
    component.appointment.symptoms = 'Headache';
    component.appointment.phoneNumber = '+919876543210';
    component.appointment.dosageInstructions = 'Once daily';
    component.appointment.fees = 250;
    component.appointment.urgency = 'medium';
    component.appointment.doctorId = 'doctor-id';
    component.appointment.appointmentStatus = 'scheduled';
    component.appointment.appointmentDate = component.minAppointmentDate;
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
    expect(submitButton.classList.contains('btn-primary')).toBe(true);

    const patientSelect = fixture.nativeElement.querySelector('#patientId') as HTMLSelectElement;
    patientSelect.value = 'patient-two';
    patientSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
  });

  it('requires dosage instructions, fees, and urgency on the appointment form', () => {
    const dosageInput = fixture.nativeElement.querySelector('#dosageInstructions') as HTMLInputElement;
    const doctorSelect = fixture.nativeElement.querySelector('#doctorId') as HTMLSelectElement;
    const patientSelect = fixture.nativeElement.querySelector('#patientId') as HTMLSelectElement;
    const dateInput = fixture.nativeElement.querySelector('#appointmentDate') as HTMLInputElement;
    const feesInput = fixture.nativeElement.querySelector('#fees') as HTMLInputElement;
    const urgencySelect = fixture.nativeElement.querySelector('#urgency') as HTMLSelectElement;
    const statusSelect = fixture.nativeElement.querySelector('#appointmentStatus') as HTMLSelectElement;

    expect(dosageInput.required).toBe(true);
    expect(doctorSelect.required).toBe(true);
    expect(patientSelect.required).toBe(true);
    expect(dateInput.required).toBe(true);
    expect(dateInput.min).toBe(component.minAppointmentDate);
    expect(feesInput.readOnly).toBe(true);
    expect(urgencySelect.required).toBe(true);
    expect(statusSelect.required).toBe(true);
  });

  it('allows status updates when an existing appointment has no dosage instructions yet', () => {
    component.isEditMode = true;
    component.appointmentLoaded = true;
    component.appointment.dosageInstructions = '';
    fixture.detectChanges();

    const dosageInput = fixture.nativeElement.querySelector('#dosageInstructions') as HTMLInputElement;
    expect(dosageInput.required).toBe(false);
  });

  it('loads the selected doctor fee and keeps it read-only', () => {
    component.onDoctorChange('doctor-id');
    fixture.detectChanges();

    expect(component.appointment.fees).toBe(250);
    expect((fixture.nativeElement.querySelector('#fees') as HTMLInputElement).readOnly).toBe(true);
  });

  it('limits doctors to editing status, date, and dosage', () => {
    getRole.mockReturnValue('DOCTOR');
    component.isEditMode = true;
    component.appointmentLoaded = true;
    component.appointment.patientName = 'Taylor';
    component.appointment.doctorName = 'Dr. Ada Lovelace';
    component.appointment.appointmentDate = component.minAppointmentDate;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#patientId')).toBeNull();
    expect(fixture.nativeElement.querySelector('#doctorId')).toBeNull();
    expect((fixture.nativeElement.querySelector('#appointmentStatus') as HTMLSelectElement).disabled).toBe(false);
    expect((fixture.nativeElement.querySelector('#appointmentDate') as HTMLInputElement).disabled).toBe(false);
    expect((fixture.nativeElement.querySelector('#dosageInstructions') as HTMLInputElement).readOnly).toBe(false);
    expect((fixture.nativeElement.querySelector('#fees') as HTMLInputElement).readOnly).toBe(true);
    expect((fixture.nativeElement.querySelector('#symptoms') as HTMLInputElement).readOnly).toBe(true);
  });

  it('sends only doctor-editable fields in a doctor appointment patch', async () => {
    getRole.mockReturnValue('DOCTOR');
    getRouteId.mockReturnValue('appointment-id');
    component.ngOnInit();
    await fixture.whenStable();

    component.appointment.dosageInstructions = 'Twice daily';
    component.appointment.appointmentStatus = 'completed';
    component.appointment.appointmentDate = component.minAppointmentDate;
    component.saveAppointment();

    expect(updateAppointment).toHaveBeenCalledWith('appointment-id', {
      dosageInstructions: 'Twice daily',
      appointmentStatus: 'completed',
      appointmentDate: component.minAppointmentDate,
    });
  });

  it('lets patients edit their own booking details without changing locked fields or status', async () => {
    getRole.mockReturnValue('PATIENT');
    getRouteId.mockReturnValue('appointment-id');
    component.ngOnInit();
    await fixture.whenStable();
    fixture.detectChanges();

    component.appointment.dosageInstructions = '';
    component.appointment.symptoms = 'Updated symptoms';
    component.appointment.urgency = 'high';
    component.appointment.doctorId = 'doctor-id';
    component.appointment.appointmentDate = '2099-01-06';
    component.appointment.appointmentStatus = 'pending';
    component.appointment.appointmentToken = 17;
    fixture.detectChanges();

    expect(getAppointmentById).toHaveBeenCalledWith('appointment-id');
    expect((fixture.nativeElement.querySelector('#patientName') as HTMLInputElement).readOnly).toBe(true);
    expect((fixture.nativeElement.querySelector('#age') as HTMLInputElement).readOnly).toBe(true);
    expect((fixture.nativeElement.querySelector('#phoneNumber') as HTMLInputElement).readOnly).toBe(true);
    expect((fixture.nativeElement.querySelector('#fees') as HTMLInputElement).disabled).toBe(true);
    expect((fixture.nativeElement.querySelector('#dosageInstructions') as HTMLInputElement).disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#symptoms')?.readOnly).toBe(false);
    expect(fixture.nativeElement.querySelector('#urgency')).toBeInstanceOf(HTMLSelectElement);
    expect(fixture.nativeElement.querySelector('#doctorId')).toBeInstanceOf(HTMLInputElement);
    expect((fixture.nativeElement.querySelector('#doctorId') as HTMLInputElement).disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('#appointmentStatus')).toBeInstanceOf(HTMLInputElement);
    expect((fixture.nativeElement.querySelector('#appointmentStatus') as HTMLInputElement).readOnly).toBe(true);
    expect((fixture.nativeElement.querySelector('#appointmentStatus') as HTMLInputElement).disabled).toBe(true);
    expect((fixture.nativeElement.querySelector('#appointmentToken') as HTMLInputElement).disabled).toBe(true);

    component.saveAppointment();

    expect(updateAppointment).toHaveBeenCalledWith('appointment-id', {
      symptoms: 'Updated symptoms',
      urgency: 'high',
      appointmentDate: '2099-01-06',
    });
  });
});
