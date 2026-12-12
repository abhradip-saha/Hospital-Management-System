import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Admindash } from './admindash/admindash.component';
import { Appointment } from './appointment/appointment.component';
import { CreateAppointmmentComponent } from './create-appointmment/create-appointmment.component';
import { PatientFormComponent } from './patient-form/patient-form.component';
import { HomeComponent } from './home/home.component';
import { DoctordashComponent } from './doctordash/doctordash.component';
import { MedicinelistComponent } from './medicinelist/medicinelist.component';
import { CreateMedicineComponent } from './create-medicine/create-medicine.component';
import { PatientDetailsComponent } from './patient-details/patient-details.component';
import { LoginComponent } from './doclogin/doclogin.component';
import { AdminDoctorsComponent } from './admin-doctors/admin-doctors.component';
import { AdminDoctorsListComponent } from './admin-doctors-list/admin-doctors-list.component';
import { RoleGuardService } from './service/role-guard.service';
import { PatientSignupComponent } from './patient-signup/patient-signup.component';
import { PatientPortalComponent } from './patient-portal/patient-portal.component';
import { PatientBookingComponent } from './patient-booking/patient-booking.component';
import { PatientLoginComponent } from './patient-login/patient-login.component';
import { PatientProfileEditComponent } from './patient-profile-edit/patient-profile-edit.component';
import { PatientDoctorDirectoryComponent } from './patient-doctor-directory/patient-doctor-directory.component';
import { DoctorProfileEditComponent } from './doctor-profile-edit/doctor-profile-edit.component';

const routes: Routes = [
  { path: 'admin/doctors/:id/edit', component: AdminDoctorsComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN'] } },
  { path: 'admin/doctors/new', component: AdminDoctorsComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN'] } },
  { path: 'admin/doctors', component: AdminDoctorsListComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN'] } },
  { path: 'admin', component: Admindash, canActivate: [RoleGuardService], data: { roles: ['ADMIN'] } },
  { path: 'appointmentlist', component: Appointment, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'DOCTOR', 'PATIENT'] } },
  { path: 'create-appointment', component: CreateAppointmmentComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN'] } },
  { path: 'edit-appointment/:id', component: CreateAppointmmentComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'DOCTOR', 'PATIENT'] } },
  { path: 'create-patient', component: PatientFormComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'DOCTOR'] } },
  { path: 'edit-patient/:id', component: PatientFormComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'DOCTOR'] } },
  { path: 'view-patient/:id', component: PatientDetailsComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'DOCTOR'] } },
  { path:'home', component: HomeComponent },
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'doctor', component: DoctordashComponent, canActivate: [RoleGuardService], data: { roles: ['DOCTOR'] } },
  { path: 'medicine', component: MedicinelistComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'DOCTOR', 'MEDICINE'] } },
  { path: 'create-medicine', component: CreateMedicineComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'MEDICINE'] } },
  { path: 'edit-medicine/:id', component: CreateMedicineComponent, canActivate: [RoleGuardService], data: { roles: ['ADMIN', 'MEDICINE'] } },
  { path: 'doctor/edit-profile', component: DoctorProfileEditComponent, canActivate: [RoleGuardService], data: { roles: ['DOCTOR'] } },
  { path: 'login', component: LoginComponent },
  { path: 'patient-login', component: PatientLoginComponent },
  { path: 'patient-signup', component: PatientSignupComponent },
  { path: 'patient/edit-profile', component: PatientProfileEditComponent, canActivate: [RoleGuardService], data: { roles: ['PATIENT'] } },
  { path: 'patient/doctors', component: PatientDoctorDirectoryComponent, canActivate: [RoleGuardService], data: { roles: ['PATIENT'] } },
  { path: 'patient', component: PatientPortalComponent, canActivate: [RoleGuardService], data: { roles: ['PATIENT'] } },
  { path: 'patient/book-appointment', component: PatientBookingComponent, canActivate: [RoleGuardService], data: { roles: ['PATIENT'] } },
  { path: 'doctor-login', redirectTo: '/login' },
  { path: 'admin-login', redirectTo: '/login' },
  { path: '**', redirectTo: '/home' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
