import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Patient } from '../class/patient.class';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PatientService {
  constructor(private httpClient:HttpClient){}

  private baseUrl: string = `${environment.apiBaseUrl}/patients`;

  getPatientList():Observable<Patient[]>{
     return this.httpClient.get<Patient[]>(`${this.baseUrl}`);
  }

  getPatientById(id: string): Observable<Patient> {
    return this.httpClient.get<Patient>(`${this.baseUrl}/${id}`);
  }

  getMyProfile(): Observable<Patient> {
    return this.httpClient.get<Patient>(`${this.baseUrl}/me`);
  }

  updateMyProfile(patient: Partial<Patient>): Observable<Patient> {
    return this.httpClient.patch<Patient>(`${this.baseUrl}/me`, patient);
  }

  createPatient(patient: Patient): Observable<Patient> {
    return this.httpClient.post<Patient>(`${this.baseUrl}/insert`, patient);
  }

  updatePatient(id: string, patient: Partial<Patient>): Observable<Patient> {
    return this.httpClient.patch<Patient>(`${this.baseUrl}/update/${id}`, patient);
  }

  deletePatient(id: string): Observable<object> {
    return this.httpClient.delete(`${this.baseUrl}/delete/${id}`);
  }
}
