import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AppointmentService } from '../service/appointment.service';
import { AppointmentClass } from '../class/appointment.class';
import { Router } from '@angular/router';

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
  symptomsOptions = computed(() =>
    [...new Set(this.appointments().map((appointment) => appointment.symptoms).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second)),
  );
  filteredAppointments = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const symptoms = this.symptomsFilter();

    return this.appointments().filter((appointment) => {
      const matchesSearch = [
        appointment.name,
        appointment.age,
        appointment.symptoms,
        appointment.number,
      ].some((value) => value.toLocaleLowerCase().includes(query));

      return matchesSearch && (!symptoms || appointment.symptoms === symptoms);
    });
  });
  actionErrorMessage = '';

  constructor(private appointmentService: AppointmentService, private router: Router) {}

  ngOnInit(): void {
    this.getAppointments();
  }
  getAppointments() {
    this.appointmentService.getAllAppointments().subscribe((data) => {
      this.appointments.set(data);
    });
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.symptomsFilter.set('');
  }
  updateAppointment(appointment: AppointmentClass) {
    if (appointment.id === undefined) {
      this.actionErrorMessage = 'Cannot update this appointment because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.router.navigate(['/edit-appointment', appointment.id], {
      state: { appointment },
    });
  }

  deleteAppointment(id: string | undefined) {
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this appointment because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.appointmentService.deleteAppointment(id).subscribe({
      next: () => this.getAppointments(),
      error: (error: unknown) => {
        console.error('Failed to delete appointment:', error);
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Appointment not found.'
            : 'Unable to delete the appointment. Please try again.';
      },
    });
  }
}
