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
import { DocloginComponent } from './doclogin/doclogin.component';
import { AdminloginComponent } from './adminlogin/adminlogin.component';
import { AdminauthguardService } from './service/adminauthguard.service';
import { DoctorauthguardService } from './service/doctorauthguard.service';

const routes: Routes = [
  { path: 'admin', component: Admindash, canActivate: [AdminauthguardService] },
  { path:'appointmentlist', component: Appointment , canActivate: [AdminauthguardService] },
  { path: 'create-appointment', component: CreateAppointmmentComponent, canActivate: [AdminauthguardService] },
  { path: 'edit-appointment/:id', component: CreateAppointmmentComponent, canActivate: [AdminauthguardService] },
  { path: 'create-patient', component: PatientFormComponent, canActivate: [AdminauthguardService, DoctorauthguardService] },
  { path: 'edit-patient/:id', component: PatientFormComponent, canActivate: [AdminauthguardService, DoctorauthguardService] },
  { path: 'view-patient/:id', component: PatientDetailsComponent, canActivate: [AdminauthguardService, DoctorauthguardService] },
  { path:'home', component: HomeComponent },
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'doctor', component: DoctordashComponent, canActivate: [DoctorauthguardService] },
  { path: 'medicine', component: MedicinelistComponent, canActivate: [DoctorauthguardService] },
  { path: 'create-medicine', component: CreateMedicineComponent, canActivate: [DoctorauthguardService] },
  { path: 'edit-medicine/:id', component: CreateMedicineComponent, canActivate: [DoctorauthguardService] },
  { path: 'doctor-login', component: DocloginComponent },
  { path: 'admin-login', component: AdminloginComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
