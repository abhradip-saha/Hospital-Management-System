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
  doctorFee: number;
  username: string;
}

export type UpdateDoctorRequest = Omit<DoctorProfile, 'id'>;

export interface CreateDoctorRequest extends UpdateDoctorRequest {
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AdminDoctorService {
  private readonly doctorsUrl = `${environment.apiBaseUrl}/admin/doctors`;

  constructor(private readonly http: HttpClient) {}

  getDoctors(): Observable<DoctorProfile[]> {
    return this.http.get<DoctorProfile[]>(this.doctorsUrl);
  }

  getDoctor(id: string): Observable<DoctorProfile> {
    return this.http.get<DoctorProfile>(`${this.doctorsUrl}/${encodeURIComponent(id)}`);
  }

  createDoctor(request: CreateDoctorRequest): Observable<DoctorProfile> {
    return this.http.post<DoctorProfile>(this.doctorsUrl, request);
  }

  updateDoctor(id: string, request: Partial<UpdateDoctorRequest>): Observable<DoctorProfile> {
    return this.http.patch<DoctorProfile>(`${this.doctorsUrl}/${encodeURIComponent(id)}`, request);
  }

  deleteDoctor(id: string): Observable<void> {
    return this.http.delete<void>(`${this.doctorsUrl}/${encodeURIComponent(id)}`);
  }
}
