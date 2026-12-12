import {
  NgModule,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app.component';
import { Admindash } from './admindash/admindash.component';
import { HttpClientModule } from '@angular/common/http';
import { Appointment } from './appointment/appointment.component';
import { CreateAppointmmentComponent } from './create-appointmment/create-appointmment.component';
import { FormsModule } from '@angular/forms';
import { PatientFormComponent } from './patient-form/patient-form.component';
import { HomeComponent } from './home/home.component';
import { DoctordashComponent } from './doctordash/doctordash.component';
import { CreateMedicineComponent } from './create-medicine/create-medicine.component';
import { PatientDetailsComponent } from './patient-details/patient-details.component';
import { LoginComponent } from './doclogin/doclogin.component';
import { AdminDoctorsComponent } from './admin-doctors/admin-doctors.component';
import { AdminDoctorsListComponent } from './admin-doctors-list/admin-doctors-list.component';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { AuthInterceptor } from './service/auth.interceptor';
import { PatientSignupComponent } from './patient-signup/patient-signup.component';
import { PatientPortalComponent } from './patient-portal/patient-portal.component';
import { PatientBookingComponent } from './patient-booking/patient-booking.component';
import { PatientLoginComponent } from './patient-login/patient-login.component';
import { PatientProfileEditComponent } from './patient-profile-edit/patient-profile-edit.component';
import { PatientDoctorDirectoryComponent } from './patient-doctor-directory/patient-doctor-directory.component';
import { DoctorProfileEditComponent } from './doctor-profile-edit/doctor-profile-edit.component';
import { SharedModule } from './shared/shared.module';

@NgModule({
  declarations: [
    App,
    Admindash,
    Appointment,
    CreateAppointmmentComponent,
    PatientFormComponent,
    HomeComponent,
    DoctordashComponent,
    CreateMedicineComponent,
    PatientDetailsComponent,
    LoginComponent,
    AdminDoctorsComponent,
    AdminDoctorsListComponent,
    PatientSignupComponent,
    PatientPortalComponent,
    PatientBookingComponent,
    PatientLoginComponent,
    PatientProfileEditComponent,
    PatientDoctorDirectoryComponent,
    DoctorProfileEditComponent,
  ],
  imports: [BrowserModule, AppRoutingModule, HttpClientModule, FormsModule, SharedModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection(),
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
  ],
  bootstrap: [App],
})
export class AppModule {}
