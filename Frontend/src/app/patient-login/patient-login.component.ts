import { Component } from '@angular/core';

@Component({
  selector: 'app-patient-login',
  standalone: false,
  template: '<app-login [isPatientLogin]="true"></app-login>',
})
export class PatientLoginComponent {}
