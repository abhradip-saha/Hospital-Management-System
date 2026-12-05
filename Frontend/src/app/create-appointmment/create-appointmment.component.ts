import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AppointmentClass } from '../class/appointment.class';
import { AppointmentService } from '../service/appointment.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-create-appointmment.component',
  standalone: false,
  templateUrl: './create-appointmment.component.html',
  styleUrl: './create-appointmment.component.css',
})
export class CreateAppointmmentComponent {
  appointment: AppointmentClass = new AppointmentClass();
  errorMessage: string | null = null;
  isEditMode = false;
  isLoading = false;
  isSaving = false;
  appointmentLoaded = false;
  private appointmentId: string | null = null;

  constructor(
    private appointmentService: AppointmentService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    this.isEditMode = true;
    this.appointmentId = idParam;
    const navigationAppointment: unknown = window.history.state?.appointment;
    if (this.isAppointmentForId(navigationAppointment, idParam)) {
      this.appointment = navigationAppointment;
      this.appointmentLoaded = true;
      return;
    }

    this.isLoading = true;
    this.appointmentService.getAppointmentById(idParam).subscribe({
      next: (appointment) => {
        this.appointment = appointment;
        this.appointmentLoaded = true;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load appointment:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 404
          ? 'Appointment not found.'
          : status === 400
            ? 'Invalid appointment ID.'
            : 'Unable to load the appointment. Please try again.';
        this.isLoading = false;
      },
    });
  }

  private isAppointmentForId(value: unknown, id: string): value is AppointmentClass {
    return (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      value.id === id &&
      'name' in value &&
      typeof value.name === 'string' &&
      'age' in value &&
      typeof value.age === 'string' &&
      'symptoms' in value &&
      typeof value.symptoms === 'string' &&
      'number' in value &&
      typeof value.number === 'string'
    );
  }

  saveAppointment(): void {
    this.errorMessage = null;
    this.isSaving = true;
    const handleSuccess = (data: AppointmentClass) => {
      console.log(this.isEditMode ? 'Appointment updated:' : 'Appointment created:', data);
      this.isSaving = false;
      this.goToAppointment();
    };
    const handleError = (error: unknown) => {
      console.error(`Failed to ${this.isEditMode ? 'update' : 'create'} appointment:`, error);
      const status = error instanceof HttpErrorResponse ? error.status : null;
      this.errorMessage = status === 404
        ? 'Appointment not found.'
        : status === 400
          ? 'Invalid appointment ID.'
          : `Unable to ${this.isEditMode ? 'update' : 'create'} the appointment. Please try again.`;
      this.isSaving = false;
    };

    if (this.isEditMode) {
      if (this.appointmentId === null) {
        this.errorMessage = 'An appointment ID is required to update this appointment.';
        this.isSaving = false;
        return;
      }

      this.appointmentService.updateAppointment(this.appointmentId, this.appointment).subscribe({
        next: handleSuccess,
        error: handleError,
      });
      return;
    }

    this.appointmentService.createAppointment(this.appointment).subscribe({
      next: handleSuccess,
      error: handleError,
    });
  }

  onSubmit(): void {
    this.saveAppointment();
  }

  goToAppointment(): void {
    this.router.navigate(['/appointmentlist']);
  }
}
