import { NgModule, provideBrowserGlobalErrorListeners } from '@angular/core';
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
import { MedicinelistComponent } from './medicinelist/medicinelist.component';
import { CreateMedicineComponent } from './create-medicine/create-medicine.component';
import { PatientDetailsComponent } from './patient-details/patient-details.component';
import { DocloginComponent } from './doclogin/doclogin.component';
import { AdminloginComponent } from './adminlogin/adminlogin.component';

@NgModule({
  declarations: [
    App,
    Admindash,
    Appointment,
    CreateAppointmmentComponent,
    PatientFormComponent,
    HomeComponent,
    DoctordashComponent,
    MedicinelistComponent,
    CreateMedicineComponent,
    PatientDetailsComponent,
    DocloginComponent,
    AdminloginComponent,
  ],
  imports: [BrowserModule, AppRoutingModule, HttpClientModule, FormsModule],
  providers: [provideBrowserGlobalErrorListeners()],
  bootstrap: [App],
})
export class AppModule {}
