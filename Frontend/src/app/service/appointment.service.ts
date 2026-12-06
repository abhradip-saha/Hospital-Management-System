import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { AppointmentClass } from '../class/appointment.class';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AppointmentService {
  constructor(private httpClient: HttpClient) {}

  private baseUrl = `${environment.apiBaseUrl}/appointments`;

  getAllAppointments(): Observable<AppointmentClass[]> {
    return this.httpClient.get<AppointmentClass[]>(`${this.baseUrl}`);
  }

  getAppointmentById(id: string): Observable<AppointmentClass> {
    return this.httpClient.get<AppointmentClass>(`${this.baseUrl}/${id}`);
  }

  createAppointment(appointment: AppointmentClass): Observable<AppointmentClass> {
    return this.httpClient.post<AppointmentClass>(`${this.baseUrl}/insert`, appointment);
  }

  bookAppointment(request: {
    doctorId: string;
    name: string;
    age: number;
    blood: string;
    phoneNumber: string;
    symptoms: string;
    urgency: string;
    appointmentDate: string;
  }): Observable<AppointmentClass> {
    return this.httpClient.post<AppointmentClass>(`${this.baseUrl}/book`, request);
  }

  updateAppointment(id: string, appointment: Partial<AppointmentClass>): Observable<AppointmentClass> {
    return this.httpClient.patch<AppointmentClass>(`${this.baseUrl}/update/${id}`, appointment);
  }

  deleteAppointment(id: string): Observable<object> {
    return this.httpClient.delete(`${this.baseUrl}/delete/${id}`);
  }
}
