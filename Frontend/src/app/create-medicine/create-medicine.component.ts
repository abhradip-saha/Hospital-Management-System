import { Component } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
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
  isLoading = false;
  isSaving = false;
  saveCompleted = false;
  isEditMode = false;
  medicineLoaded = false;
  private medicineId: string | null = null;

  constructor(
    private medicineService: MedicineService,
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    this.isEditMode = true;
    this.medicineId = idParam;
    const navigationMedicine: unknown = window.history.state?.medicine;
    if (this.isMedicineForId(navigationMedicine, idParam)) {
      this.medicine = navigationMedicine;
      this.medicineLoaded = true;
      return;
    }

    this.loadMedicine(idParam);
  }

  retryLoadMedicine(): void {
    if (this.medicineId === null) {
      this.errorMessage = 'A medicine ID is required to load this medicine.';
      return;
    }

    this.loadMedicine(this.medicineId);
  }

  private loadMedicine(id: string): void {
    this.errorMessage = null;
    this.medicineLoaded = false;
    this.isLoading = true;
    this.medicineService.getMedicineById(id).subscribe({
      next: (medicine) => {
        this.medicine = {
          id: medicine.id,
          drugName: medicine.drugName,
          stock: medicine.stock,
        };
        this.medicineLoaded = true;
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load medicine:', error);
        const status = error instanceof HttpErrorResponse ? error.status : null;
        this.errorMessage = status === 404
          ? 'Medicine not found.'
          : status === 400
            ? 'Invalid medicine ID.'
            : 'Unable to load the medicine. Please try again.';
        this.isLoading = false;
      },
    });
  }

  private isMedicineForId(value: unknown, id: string): value is MedicineClass {
    return (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      value.id === id &&
      'drugName' in value &&
      typeof value.drugName === 'string' &&
      'stock' in value &&
      (typeof value.stock === 'number' || value.stock === null)
    );
  }

  saveMedicine(): void {
    if (this.isSaving || this.saveCompleted) {
      return;
    }

    this.errorMessage = null;

    const drugName = String(this.medicine.drugName).trim();
    const stock = this.medicine.stock;
    if (!drugName) {
      this.errorMessage = 'Medicine name is required.';
      return;
    }
    if (stock === null || !Number.isInteger(stock) || stock < 0) {
      this.errorMessage = 'Stock must be a whole number of zero or more.';
      return;
    }

    this.isSaving = true;
    const medicine = { drugName, stock };

    const saveRequest = this.isEditMode
      ? this.medicineId === null
        ? null
        : this.medicineService.updateMedicine(this.medicineId, medicine)
      : this.medicineService.createMedicine(medicine);

    if (saveRequest === null) {
      this.isSaving = false;
      this.errorMessage = 'A medicine ID is required to update this medicine.';
      return;
    }

    saveRequest.subscribe({
      next: () => {
        this.isSaving = false;
        this.saveCompleted = true;
        this.navigateAfterSave();
      },
      error: (error: unknown) => {
        this.handleSaveError(error, this.isEditMode ? 'update' : 'create');
        this.isSaving = false;
      },
    });
  }

  private handleSaveError(error: unknown, action: 'create' | 'update'): void {
    console.error(`Failed to ${action} medicine:`, error);
    const status = error instanceof HttpErrorResponse ? error.status : null;
    this.errorMessage = (status === 400 ? getValidationErrorMessage(error) : null)
      ?? (status === 404
      ? action === 'update'
        ? 'Medicine not found.'
        : 'The medicine creation endpoint was not found.'
      : status === 409
        ? getServerErrorMessage(error)
          ?? `The medicine could not be ${action === 'update' ? 'updated' : 'created'} because of a data conflict.`
      : status === 400
        ? action === 'update'
          ? 'The medicine update request was rejected. Check the ID and entered values.'
          : 'Medicine details were rejected. Check the entered values and try again.'
        : status === 0
          ? `Could not reach the server while trying to ${action} the medicine. Check your connection and try again.`
          : status !== null && status >= 500
            ? `The server could not ${action} the medicine. Please try again later.`
            : `Unable to ${action} the medicine. Please try again.`);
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
