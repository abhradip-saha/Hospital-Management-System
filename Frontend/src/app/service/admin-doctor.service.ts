import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DoctorProfile {
  id: string;
  firstName: string;
  lastName: string;
  age: number;
  specialization: string;
  email: string;
  phoneNumber: string;
  username: string;
}

export interface CreateDoctorRequest extends Omit<DoctorProfile, 'id'> {
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AdminDoctorService {
  private readonly doctorsUrl = `${environment.apiBaseUrl}/admin/doctors`;

  constructor(private readonly http: HttpClient) {}

  getDoctors(): Observable<DoctorProfile[]> {
    return this.http.get<DoctorProfile[]>(this.doctorsUrl);
  }

  createDoctor(request: CreateDoctorRequest): Observable<DoctorProfile> {
    return this.http.post<DoctorProfile>(this.doctorsUrl, request);
  }
}
