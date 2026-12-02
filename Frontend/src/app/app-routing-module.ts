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

const routes: Routes = [
  { path: 'admin', component: Admindash },
  { path:'appointmentlist', component: Appointment },
  { path: 'create-appointment', component: CreateAppointmmentComponent },
  { path: 'edit-appointment/:id', component: CreateAppointmmentComponent },
  { path: 'create-patient', component: PatientFormComponent },
  { path: 'edit-patient/:id', component: PatientFormComponent },
  { path: 'view-patient/:id', component: PatientDetailsComponent },
  { path:'home', component: HomeComponent },
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  { path: 'doctor', component: DoctordashComponent },
  { path: 'medicine', component: MedicinelistComponent },
  { path: 'create-medicine', component: CreateMedicineComponent },
  { path: 'edit-medicine/:id', component: CreateMedicineComponent },
  { path: 'doctor-login', component: DocloginComponent },
  { path: 'admin-login', component: AdminloginComponent },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
