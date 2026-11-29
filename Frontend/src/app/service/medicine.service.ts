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
}
