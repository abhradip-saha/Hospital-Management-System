import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AppointmentService } from '../service/appointment.service';
import { AppointmentClass, calculateAppointmentTotal, calculateConvenienceFee } from '../class/appointment.class';
import { navigateWithHandling } from '../navigation';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';

function localDateString(): string {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

@Component({
  selector: 'app-appointment',
  standalone: false,
  templateUrl: './appointment.component.html',
  styleUrl: './appointment.component.css',
})
export class Appointment {
  appointments = signal<AppointmentClass[]>([]);
  searchTerm = signal('');
  symptomsFilter = signal('');
  urgencyFilter = signal('');
  readonly today = localDateString();
  appointmentDateFilter = signal(this.today);
  symptomsOptions = computed(() =>
    [...new Set(this.appointments().map((appointment) => appointment.symptoms).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
  );
  urgencyOptions = computed(() =>
    [...new Set(this.appointments().map((appointment) => appointment.urgency).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
  );
  filteredAppointments = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const symptoms = this.symptomsFilter();
    const urgency = this.urgencyFilter();
    const appointmentDate = this.appointmentDateFilter();

    return this.appointments().filter((appointment) => {
      const matchesSearch = [
        appointment.name,
        String(appointment.age ?? ''),
        appointment.symptoms,
        appointment.phoneNumber,
        appointment.dosageInstructions,
        String(appointment.fees ?? ''),
        appointment.urgency,
        appointment.appointmentStatus,
        appointment.doctorName,
        appointment.patientName,
        String(appointment.fees ?? ''),
        appointment.appointmentDate,
        String(appointment.appointmentToken ?? ''),
      ].some((value) => value.toLocaleLowerCase().includes(query));

      return matchesSearch &&
        (!appointmentDate || appointment.appointmentDate === appointmentDate) &&
        (!symptoms || appointment.symptoms === symptoms) &&
        (!urgency || appointment.urgency === urgency);
    });
  });
  actionErrorMessage = '';
  loadErrorMessage = '';
  isLoading = false;
  deletingId: string | null = null;
  receipt: AppointmentClass | null = null;

  constructor(
    private appointmentService: AppointmentService,
    private router: Router,
    private authService: AuthService,
    private authSession: AuthSessionService,
  ) {}

  get isAdmin(): boolean {
    return this.authSession.getRole() === 'ADMIN';
  }

  get isPatient(): boolean {
    return this.authSession.getRole() === 'PATIENT';
  }

  get isDoctor(): boolean {
    return this.authSession.getRole() === 'DOCTOR';
  }

  convenienceFee(appointment: AppointmentClass): number {
    return calculateConvenienceFee(appointment.fees);
  }

  totalAppointmentFee(appointment: AppointmentClass): number {
    return calculateAppointmentTotal(appointment.fees);
  }

  openReceipt(appointment: AppointmentClass): void {
    this.receipt = appointment;
  }

  closeReceipt(): void {
    this.receipt = null;
  }

  printReceipt(): void {
    window.print();
  }

  ngOnInit(): void {
    this.appointmentDateFilter.set(this.isPatient ? '' : this.today);
    this.getAppointments();
  }
  getAppointments() {
    this.isLoading = true;
    this.loadErrorMessage = '';
    this.appointmentService.getAllAppointments().subscribe({
      next: (data) => {
        this.appointments.set(data);
        this.actionErrorMessage = '';
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load appointments:', error);
        this.loadErrorMessage = 'Unable to load appointments. Please try again.';
        this.isLoading = false;
      },
    });
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.symptomsFilter.set('');
    this.urgencyFilter.set('');
    this.appointmentDateFilter.set(this.isPatient ? '' : this.today);
  }

  clearDateFilter(): void {
    this.appointmentDateFilter.set('');
  }
  updateAppointment(appointment: AppointmentClass) {
    if (appointment.id === undefined) {
      this.actionErrorMessage = 'Cannot update this appointment because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    navigateWithHandling(this.router, ['/edit-appointment', appointment.id], (reason, error) => {
      if (reason === 'error') {
        console.error('Failed to open appointment editor:', error);
      }
      this.actionErrorMessage = reason === 'cancelled'
        ? 'Opening the appointment editor was cancelled.'
        : 'Unable to open the appointment editor. Please try again.';
    }, {
      state: { appointment },
    });
  }

  deleteAppointment(appointment: AppointmentClass) {
    if (this.isDoctor) {
      this.actionErrorMessage = 'Doctors cannot delete appointments.';
      return;
    }

    const id = appointment.id;
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this appointment because its ID is missing.';
      return;
    }

    if (!window.confirm(
      `Delete the appointment for ${appointment.name} on ${appointment.appointmentDate}?`,
    )) {
      return;
    }

    this.actionErrorMessage = '';
    this.deletingId = id;
    this.appointmentService.deleteAppointment(id).subscribe({
      next: () => {
        this.deletingId = null;
        this.getAppointments();
      },
      error: (error: unknown) => {
        console.error('Failed to delete appointment:', error);
        this.deletingId = null;
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Appointment not found.'
            : 'Unable to delete the appointment. Please try again.';
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
