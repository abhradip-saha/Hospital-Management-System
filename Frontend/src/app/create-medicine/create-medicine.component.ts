import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { MedicineClass } from '../class/medicine.class';
import { navigateWithHandling } from '../navigation';
import { MedicineService } from '../service/medicine.service';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';
import { AuthService } from '../service/auth.service';

@Component({
  selector: 'app-create-medicine',
  standalone: false,
  templateUrl: './create-medicine.component.html',
})
export class CreateMedicineComponent {
  medicine: MedicineClass = new MedicineClass();
  errorMessage: string | null = null;
  isSaving = false;
  saveCompleted = false;

  constructor(
    private medicineService: MedicineService,
    private router: Router,
    private authService: AuthService,
  ) {}

  saveMedicine(): void {
    if (this.isSaving || this.saveCompleted) {
      return;
    }

    this.errorMessage = null;

    const drugName = String(this.medicine.drugName).trim();
    const stock = this.medicine.stock;
    const price = this.medicine.price;
    const gstRate = this.medicine.gstRate ?? 0;
    if (!drugName) {
      this.errorMessage = 'Medicine name is required.';
      return;
    }
    if (stock === null || !Number.isInteger(stock) || stock < 0) {
      this.errorMessage = 'Stock must be a whole number of zero or more.';
      return;
    }

    const priceError = this.getPriceValidationError(price);
    if (priceError !== null) {
      this.errorMessage = priceError;
      return;
    }
    const gstRateError = this.getGstRateValidationError(gstRate);
    if (gstRateError !== null) {
      this.errorMessage = gstRateError;
      return;
    }

    this.isSaving = true;
    this.medicineService.createMedicine({ drugName, stock, price, gstRate }).subscribe({
      next: () => {
        this.isSaving = false;
        this.saveCompleted = true;
        this.navigateAfterSave();
      },
      error: (error: unknown) => {
        this.handleSaveError(error);
        this.isSaving = false;
      },
    });
  }

  private getPriceValidationError(price: number | null): string | null {
    if (price === null || !Number.isFinite(price)) {
      return 'Price is required.';
    }
    if (price < 0) {
      return 'Price must be zero or more.';
    }
    if (price >= 10_000_000_000) {
      return 'Price must be less than 10,000,000,000 rupees.';
    }
    if (Number(price.toFixed(2)) !== price) {
      return 'Price must have no more than two decimal places.';
    }
    return null;
  }

  private getGstRateValidationError(gstRate: number | null): string | null {
    if (gstRate === null || !Number.isFinite(gstRate)) {
      return 'GST rate is required.';
    }
    if (gstRate < 0 || gstRate > 100) {
      return 'GST rate must be between 0 and 100 percent.';
    }
    if (Number(gstRate.toFixed(2)) !== gstRate) {
      return 'GST rate must have no more than two decimal places.';
    }
    return null;
  }

  private handleSaveError(error: unknown): void {
    console.error('Failed to create medicine:', error);
    const status = error instanceof HttpErrorResponse ? error.status : null;
    this.errorMessage = (status === 400 ? getValidationErrorMessage(error) : null)
      ?? (status === 404
        ? 'The medicine creation endpoint was not found.'
        : status === 409
          ? getServerErrorMessage(error) ?? 'A medicine with this name already exists.'
          : status === 400
            ? 'Medicine details were rejected. Check the entered values and try again.'
            : status === 0
              ? 'Could not reach the server while trying to create the medicine. Check your connection and try again.'
              : status !== null && status >= 500
                ? 'The server could not create the medicine. Please try again later.'
                : 'Unable to create the medicine. Please try again.');
  }

  navigateAfterSave(): void {
    this.errorMessage = null;
    navigateWithHandling(this.router, ['/medicine'], (reason, error) => {
      if (reason === 'cancelled') {
        this.errorMessage = 'Medicine saved, but navigation to the medicine list was cancelled.';
        return;
      }

      console.error('Failed to navigate after saving medicine:', error);
      this.errorMessage = 'Medicine saved, but could not navigate to the medicine list.';
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
