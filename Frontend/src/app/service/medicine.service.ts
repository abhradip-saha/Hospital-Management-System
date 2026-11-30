import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MedicineClass } from '../class/medicine.class';

@Injectable({
  providedIn: 'root',
})
export class MedicineService {
  constructor(private httpClient: HttpClient) {}

  private baseUrl = 'http://localhost:8080/api/medicines';

  getMedicines():Observable<MedicineClass[]> {
    return this.httpClient.get<MedicineClass[]>(`${this.baseUrl}`);
  }

  createMedicine(medicine: Omit<MedicineClass, 'id'>): Observable<MedicineClass> {
    return this.httpClient.post<MedicineClass>(`${this.baseUrl}/insert`, medicine);
  }

  getMedicineById(id: number): Observable<MedicineClass> {
    return this.httpClient.get<MedicineClass>(`${this.baseUrl}/${id}`);
  }

  updateMedicine(id: number, medicine: Omit<MedicineClass, 'id'>): Observable<MedicineClass> {
    return this.httpClient.put<MedicineClass>(`${this.baseUrl}/update/${id}`, medicine);
  }

  deleteMedicine(id: number): Observable<object> {
    return this.httpClient.delete(`${this.baseUrl}/delete/${id}`);
  }
}
