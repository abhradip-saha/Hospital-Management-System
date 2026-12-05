import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MedicineClass } from '../class/medicine.class';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MedicineService {
  constructor(private httpClient: HttpClient) {}

  private baseUrl = `${environment.apiBaseUrl}/medicines`;

  getMedicines():Observable<MedicineClass[]> {
    return this.httpClient.get<MedicineClass[]>(`${this.baseUrl}`);
  }

  createMedicine(medicine: Omit<MedicineClass, 'id'>): Observable<MedicineClass> {
    return this.httpClient.post<MedicineClass>(`${this.baseUrl}/insert`, medicine);
  }

  getMedicineById(id: string): Observable<MedicineClass> {
    return this.httpClient.get<MedicineClass>(`${this.baseUrl}/${id}`);
  }

  updateMedicine(id: string, medicine: Partial<Omit<MedicineClass, 'id'>>): Observable<MedicineClass> {
    return this.httpClient.patch<MedicineClass>(`${this.baseUrl}/update/${id}`, medicine);
  }

  deleteMedicine(id: string): Observable<object> {
    return this.httpClient.delete(`${this.baseUrl}/delete/${id}`);
  }
}
