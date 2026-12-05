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

@Injectable({ providedIn: 'root' })
export class DoctorDirectoryService {
  private readonly doctorsUrl = `${environment.apiBaseUrl}/doctors`;

  constructor(private readonly http: HttpClient) {}

  getDoctors(): Observable<DoctorDirectoryEntry[]> {
    return this.http.get<DoctorDirectoryEntry[]>(this.doctorsUrl);
  }
}
