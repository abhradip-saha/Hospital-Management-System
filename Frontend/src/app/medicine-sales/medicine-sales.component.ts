import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { MedicineClass } from '../class/medicine.class';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { MedicineService } from '../service/medicine.service';
import {
  CreateMedicineSale,
  MedicineSale,
  MedicineSaleSummary,
  MedicineSalesPage,
  MedicineSalesService,
} from '../service/medicine-sales.service';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';

interface CartLine {
  key: number;
  medicineId: string;
  quantity: number;
}

@Component({
  selector: 'app-medicine-sales',
  standalone: false,
  templateUrl: './medicine-sales.component.html',
  styleUrl: './medicine-sales.component.css',
})
export class MedicineSalesComponent {
  readonly pageSize = 20;
  medicines: MedicineClass[] = [];
  salesPage: MedicineSalesPage | null = null;
  private nextLineKey = 0;
  cart: CartLine[] = [this.newCartLine()];
  customerName = '';
  receipt: MedicineSale | null = null;
  currentPage = 0;
  isLoadingMedicines = false;
  isLoadingSales = false;
  isSaving = false;
  isLoadingReceipt = false;
  errorMessage = '';

  constructor(
    private readonly medicineService: MedicineService,
    private readonly salesService: MedicineSalesService,
    private readonly authService: AuthService,
    private readonly authSession: AuthSessionService,
    private readonly router: Router,
    private readonly route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    if (this.isMedicineProfile) {
      this.loadMedicines();
    }
    this.loadSales();
    this.route.queryParamMap.subscribe((params) => {
      const receiptId = params.get('receipt');
      if (receiptId && receiptId !== this.receipt?.id) {
        this.openReceipt(receiptId);
      }
    });
  }

  get isMedicineProfile(): boolean {
    return this.authSession.getRole() === 'MEDICINE';
  }

  get canSubmitSale(): boolean {
    if (this.isSaving || this.cart.length === 0) {
      return false;
    }

    const quantities = new Map<string, number>();
    for (const line of this.cart) {
      if (!line.medicineId || !Number.isInteger(line.quantity) || line.quantity < 1) {
        return false;
      }
      if (quantities.has(line.medicineId)) {
        return false;
      }
      quantities.set(line.medicineId, line.quantity);
    }

    for (const [medicineId, quantity] of quantities) {
      const medicine = this.findMedicine(medicineId);
      if (!medicine || quantity > Number(medicine.stock)) {
        return false;
      }
    }
    return true;
  }

  get estimatedSubtotal(): number {
    return this.roundMoney(this.cart.reduce((total, line) => total + this.lineSubtotal(line), 0));
  }

  get estimatedTax(): number {
    return this.roundMoney(this.cart.reduce((total, line) => total + this.lineTax(line), 0));
  }

  get estimatedTotal(): number {
    return this.roundMoney(this.estimatedSubtotal + this.estimatedTax);
  }

  loadMedicines(): void {
    this.isLoadingMedicines = true;
    this.medicineService.getMedicines().subscribe({
      next: (medicines) => {
        this.medicines = medicines;
        this.isLoadingMedicines = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load medicines for sales:', error);
        this.errorMessage = 'Unable to load medicines. Please try again.';
        this.isLoadingMedicines = false;
      },
    });
  }

  loadSales(): void {
    this.isLoadingSales = true;
    this.salesService.getSales(this.currentPage, this.pageSize).subscribe({
      next: (page) => {
        this.salesPage = page;
        this.isLoadingSales = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load medicine sales:', error);
        this.errorMessage = 'Unable to load sales history. Please try again.';
        this.isLoadingSales = false;
      },
    });
  }

  addCartLine(): void {
    this.cart = [...this.cart, this.newCartLine()];
  }

  removeCartLine(key: number): void {
    this.cart = this.cart.filter((line) => line.key !== key);
    if (this.cart.length === 0) {
      this.cart = [this.newCartLine()];
    }
  }

  findMedicine(id: string): MedicineClass | undefined {
    return this.medicines.find((medicine) => medicine.id === id);
  }

  isOutOfStock(medicine: MedicineClass): boolean {
    return Number(medicine.stock) <= 0;
  }

  isMedicineSelectedElsewhere(medicineId: string | undefined, currentLineKey: number): boolean {
    return medicineId !== undefined &&
      this.cart.some((line) => line.key !== currentLineKey && line.medicineId === medicineId);
  }

  lineSubtotal(line: CartLine): number {
    const medicine = this.findMedicine(line.medicineId);
    if (!medicine || !Number.isInteger(line.quantity) || line.quantity < 1) {
      return 0;
    }
    return this.roundMoney(Number(medicine.price) * line.quantity);
  }

  lineTax(line: CartLine): number {
    const medicine = this.findMedicine(line.medicineId);
    if (!medicine) {
      return 0;
    }
    return this.roundMoney(this.lineSubtotal(line) * Number(medicine.gstRate ?? 0) / 100);
  }

  submitSale(): void {
    if (!this.canSubmitSale) {
      this.errorMessage = 'Select medicines and quantities that are currently in stock.';
      return;
    }

    const request: CreateMedicineSale = {
      customerName: this.customerName.trim() || null,
      items: this.cart.map((line) => ({ medicineId: line.medicineId, quantity: line.quantity })),
    };

    this.errorMessage = '';
    this.isSaving = true;
    this.salesService.createSale(request).subscribe({
      next: (receipt) => {
        this.receipt = receipt;
        this.isSaving = false;
        this.customerName = '';
        this.cart = [this.newCartLine()];
        this.currentPage = 0;
        this.loadMedicines();
        this.loadSales();
      },
      error: (error: unknown) => {
        console.error('Failed to complete medicine sale:', error);
        this.isSaving = false;
        this.errorMessage = error instanceof HttpErrorResponse && error.status === 409
          ? getServerErrorMessage(error) ?? 'Stock changed before the sale could be completed. Refresh and try again.'
          : getValidationErrorMessage(error)
            ?? 'Unable to complete the sale. Please check the entered quantities and try again.';
      },
    });
  }

  openReceipt(id: string): void {
    this.isLoadingReceipt = true;
    this.errorMessage = '';
    this.salesService.getSale(id).subscribe({
      next: (receipt) => {
        this.receipt = receipt;
        this.isLoadingReceipt = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load medicine sale receipt:', error);
        this.errorMessage = error instanceof HttpErrorResponse && error.status === 404
          ? 'The requested receipt could not be found.'
          : 'Unable to load the receipt. Please try again.';
        this.isLoadingReceipt = false;
      },
    });
  }

  closeReceipt(): void {
    this.receipt = null;
    if (this.route.snapshot.queryParamMap.has('receipt')) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { receipt: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
    }
  }

  previousPage(): void {
    if (this.currentPage > 0) {
      this.currentPage -= 1;
      this.loadSales();
    }
  }

  nextPage(): void {
    if (this.salesPage && !this.salesPage.last) {
      this.currentPage += 1;
      this.loadSales();
    }
  }

  receiptButtonLabel(sale: MedicineSaleSummary): string {
    return `Receipt for ${sale.id.slice(0, 8)}`;
  }

  printReceipt(): void {
    window.print();
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/home']);
  }

  private newCartLine(): CartLine {
    this.nextLineKey += 1;
    return { key: this.nextLineKey, medicineId: '', quantity: 1 };
  }

  private roundMoney(amount: number): number {
    return Math.round((amount + Number.EPSILON) * 100) / 100;
  }
}
