import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MedicineSaleItem {
  medicineId: string;
  medicineName: string;
  unitPrice: number;
  quantity: number;
  gstRate: number;
  lineSubtotal: number;
  lineTax: number;
}

export interface MedicineSaleSummary {
  id: string;
  createdAt: string;
  customerName: string | null;
  subtotal: number;
  taxTotal: number;
  total: number;
  itemCount: number;
}

export interface MedicineSale extends MedicineSaleSummary {
  items: MedicineSaleItem[];
}

export interface MedicineSalesPage {
  content: MedicineSaleSummary[];
  number: number;
  totalPages: number;
  totalElements: number;
  first: boolean;
  last: boolean;
}

export interface MedicineSalesDashboard {
  medicineCount: number;
  stockUnitCount: number;
  outOfStockCount: number;
  todaySaleCount: number;
  todaySalesTotal: number;
  todayTaxTotal: number;
  recentSales: MedicineSaleSummary[];
}

export interface CreateMedicineSale {
  customerName: string | null;
  items: Array<{ medicineId: string; quantity: number }>;
}

@Injectable({
  providedIn: 'root',
})
export class MedicineSalesService {
  private readonly baseUrl = `${environment.apiBaseUrl}/medicine-sales`;

  constructor(private readonly http: HttpClient) {}

  createSale(request: CreateMedicineSale): Observable<MedicineSale> {
    return this.http.post<MedicineSale>(this.baseUrl, request);
  }

  getSales(page = 0, size = 20): Observable<MedicineSalesPage> {
    return this.http.get<MedicineSalesPage>(this.baseUrl, { params: { page, size } });
  }

  getSale(id: string): Observable<MedicineSale> {
    return this.http.get<MedicineSale>(`${this.baseUrl}/${id}`);
  }

  getDashboard(): Observable<MedicineSalesDashboard> {
    return this.http.get<MedicineSalesDashboard>(`${this.baseUrl}/dashboard`);
  }
}
