import { Component, EventEmitter, Output } from '@angular/core';
import { AuthSessionService } from '../service/auth-session.service';

interface NavigationItem {
  label: string;
  path: string;
}

@Component({
  selector: 'app-staff-navbar',
  standalone: false,
  templateUrl: './staff-navbar.component.html',
})
export class StaffNavbarComponent {
  @Output() readonly logoutRequested = new EventEmitter<void>();

  constructor(private readonly authSession: AuthSessionService) {}

  get navigationItems(): NavigationItem[] {
    if (this.authSession.getRole() === 'ADMIN') {
      return [
        { label: 'Medicine dashboard', path: '/medicine/dashboard' },
        { label: 'Patients', path: '/admin' },
        { label: 'Appointments', path: '/appointmentlist' },
        { label: 'Medicines', path: '/medicine' },
        { label: 'Medicine sales', path: '/medicine/sales' },
        { label: 'Doctor directory', path: '/admin/doctors' },
      ];
    }

    if (this.authSession.getRole() === 'PATIENT') {
      return [
        { label: 'My profile', path: '/patient' },
        { label: 'Doctor directory', path: '/patient/doctors' },
        { label: 'Book appointment', path: '/patient/book-appointment' },
        { label: 'My appointments', path: '/appointmentlist' },
      ];
    }

    if (this.authSession.getRole() === 'MEDICINE') {
      return [
        { label: 'Dashboard', path: '/medicine/dashboard' },
        { label: 'Medicines', path: '/medicine' },
        { label: 'Medicine sales', path: '/medicine/sales' },
      ];
    }

    return [
      { label: 'My Profile', path: '/doctor' },
      { label: 'My Appointments', path: '/appointmentlist' },
      { label: 'Medicines', path: '/medicine' },
    ];
  }
}
