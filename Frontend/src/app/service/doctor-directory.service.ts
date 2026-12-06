import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface DoctorDirectoryEntry {
  id: string;
  firstName: string;
  lastName: string;
  specialization: string;
  doctorFee: number;
}

export interface DoctorProfile extends DoctorDirectoryEntry {
  age: number;
  email: string;
  phoneNumber: string;
  username: string;
}

export type UpdateDoctorProfileRequest = Pick<
  DoctorProfile,
  'firstName' | 'lastName' | 'age' | 'specialization' | 'email' | 'phoneNumber' | 'doctorFee'
>;

@Injectable({ providedIn: 'root' })
export class DoctorDirectoryService {
  private readonly doctorsUrl = `${environment.apiBaseUrl}/doctors`;

  constructor(private readonly http: HttpClient) {}

  getDoctors(): Observable<DoctorDirectoryEntry[]> {
    return this.http.get<DoctorDirectoryEntry[]>(this.doctorsUrl);
  }

  getMyProfile(): Observable<DoctorProfile> {
    return this.http.get<DoctorProfile>(`${this.doctorsUrl}/me`);
  }

  updateMyProfile(profile: UpdateDoctorProfileRequest): Observable<DoctorProfile> {
    return this.http.patch<DoctorProfile>(`${this.doctorsUrl}/me`, profile);
  }
}
