import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MedicineService } from '../service/medicine.service';
import { MedicineClass } from '../class/medicine.class';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { getServerErrorMessage, getValidationErrorMessage } from '../validation-error';

@Component({
  selector: 'app-medicinelist.component',
  standalone: false,
  templateUrl: './medicinelist.component.html',
  styleUrl: './medicinelist.component.css',
})
export class MedicinelistComponent {

  medicines = signal<MedicineClass[]>([]);
  searchTerm = signal('');
  stockFilter = signal<'all' | 'in-stock' | 'out-of-stock'>('all');
  filteredMedicines = computed(() => {
    const query = this.searchTerm().trim().toLocaleLowerCase();
    const stockFilter = this.stockFilter();

    return this.medicines().filter((medicine) => {
      const searchableValues = this.canManageMedicines
        ? [medicine.drugName, String(medicine.stock ?? '')]
        : [medicine.drugName];
      const matchesSearch = searchableValues
        .some((value) => value.toLocaleLowerCase().includes(query));
      const hasStock = Number(medicine.stock) > 0;
      const matchesStock =
        stockFilter === 'all' ||
        (stockFilter === 'in-stock' && hasStock) ||
        (stockFilter === 'out-of-stock' && !hasStock);

      return matchesSearch && matchesStock;
    });
  });
  actionErrorMessage = '';
  loadErrorMessage = '';
  isLoading = false;
  deletingId: string | null = null;
  updatingId: string | null = null;
  editingStockId: string | null = null;
  stockDraft: number | null = null;
  editingNameId: string | null = null;
  nameDraft: string | null = null;
  editingPriceId: string | null = null;
  priceDraft: number | null = null;
  editingGstId: string | null = null;
  gstRateDraft: number | null = null;

  constructor(
    private medicineService: MedicineService,
    private router: Router,
    private authService: AuthService,
    private authSession: AuthSessionService,
  ) {}

  get canManageMedicines(): boolean {
    return this.authSession.hasAnyRole(['ADMIN', 'MEDICINE']);
  }

  get isAdmin(): boolean {
    return this.authSession.getRole() === 'ADMIN';
  }

  get isEditingField(): boolean {
    return this.editingStockId !== null ||
      this.editingNameId !== null ||
      this.editingPriceId !== null ||
    this.editingGstId !== null;
  }

  ngOnInit(): void {
    this.getMedicine();
  }


  getMedicine(){
    this.isLoading = true;
    this.loadErrorMessage = '';
    this.medicineService.getMedicines().subscribe({
      next: (data) => {
        this.medicines.set(data);
        this.actionErrorMessage = '';
        this.isLoading = false;
      },
      error: (error: unknown) => {
        console.error('Failed to load medicines:', error);
        this.loadErrorMessage = 'Unable to load medicines. Please try again.';
        this.isLoading = false;
      },
    });
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.stockFilter.set('all');
  }

  isInStock(medicine: MedicineClass): boolean {
    return Number(medicine.stock) > 0;
  }

  beginStockEdit(medicine: MedicineClass): void {
    if (
      !this.canManageMedicines ||
      medicine.id === undefined ||
      this.updatingId !== null ||
      this.deletingId !== null ||
      this.isEditingField
    ) {
      return;
    }

    this.actionErrorMessage = '';
    this.editingStockId = medicine.id;
    this.stockDraft = medicine.stock;
  }

  cancelStockEdit(): void {
    this.editingStockId = null;
    this.stockDraft = null;
  }

  saveStock(id: string | undefined): void {
    if (!this.canManageMedicines || id === undefined || id !== this.editingStockId) {
      return;
    }
    if (this.updatingId !== null || this.deletingId !== null) {
      return;
    }

    const stock = this.stockDraft;
    if (stock === null || !Number.isInteger(stock) || stock < 0) {
      this.actionErrorMessage = 'Stock must be a whole number of zero or more.';
      return;
    }

    this.actionErrorMessage = '';
    this.updatingId = id;
    this.medicineService.updateMedicine(id, { stock }).subscribe({
      next: (updatedMedicine) => {
        this.medicines.update((medicines) =>
          medicines.map((current) => current.id === updatedMedicine.id ? updatedMedicine : current));
        this.updatingId = null;
        this.cancelStockEdit();
      },
      error: (error: unknown) => {
        console.error('Failed to update medicine stock:', error);
        this.updatingId = null;
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Medicine not found.'
            : 'Unable to update medicine stock. Please try again.';
      },
    });
  }

  beginPriceEdit(medicine: MedicineClass): void {
    if (
      !this.canManageMedicines ||
      medicine.id === undefined ||
      this.updatingId !== null ||
      this.deletingId !== null ||
      this.isEditingField
    ) {
      return;
    }

    this.actionErrorMessage = '';
    this.editingPriceId = medicine.id;
    this.priceDraft = medicine.price;
  }

  cancelPriceEdit(): void {
    this.editingPriceId = null;
    this.priceDraft = null;
  }

  beginGstEdit(medicine: MedicineClass): void {
    if (
      !this.canManageMedicines ||
      medicine.id === undefined ||
      this.updatingId !== null ||
      this.deletingId !== null ||
      this.isEditingField
    ) {
      return;
    }

    this.actionErrorMessage = '';
    this.editingGstId = medicine.id;
    this.gstRateDraft = medicine.gstRate ?? 0;
  }

  cancelGstEdit(): void {
    this.editingGstId = null;
    this.gstRateDraft = null;
  }

  saveGst(id: string | undefined): void {
    if (!this.canManageMedicines || id === undefined || id !== this.editingGstId) {
      return;
    }
    if (this.updatingId !== null || this.deletingId !== null) {
      return;
    }

    const gstRate = this.gstRateDraft;
    if (gstRate === null || !Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
      this.actionErrorMessage = 'GST rate must be between 0 and 100 percent.';
      return;
    }
    if (Number(gstRate.toFixed(2)) !== gstRate) {
      this.actionErrorMessage = 'GST rate must have no more than two decimal places.';
      return;
    }

    this.actionErrorMessage = '';
    this.updatingId = id;
    this.medicineService.updateMedicine(id, { gstRate }).subscribe({
      next: (updatedMedicine) => {
        this.medicines.update((medicines) =>
          medicines.map((current) => current.id === id ? updatedMedicine : current));
        this.updatingId = null;
        this.cancelGstEdit();
      },
      error: (error: unknown) => {
        console.error('Failed to update medicine tax details:', error);
        this.updatingId = null;
        this.actionErrorMessage = getValidationErrorMessage(error)
          ?? 'Unable to update medicine tax details. Please try again.';
      },
    });
  }

  beginNameEdit(medicine: MedicineClass): void {
    if (
      !this.canManageMedicines ||
      medicine.id === undefined ||
      this.updatingId !== null ||
      this.deletingId !== null ||
      this.isEditingField
    ) {
      return;
    }

    this.actionErrorMessage = '';
    this.editingNameId = medicine.id;
    this.nameDraft = medicine.drugName;
  }

  cancelNameEdit(): void {
    this.editingNameId = null;
    this.nameDraft = null;
  }

  saveName(id: string | undefined): void {
    if (!this.canManageMedicines || id === undefined || id !== this.editingNameId) {
      return;
    }
    if (this.updatingId !== null || this.deletingId !== null || this.editingPriceId !== null) {
      return;
    }

    const drugName = this.nameDraft?.trim() ?? '';
    if (!drugName) {
      this.actionErrorMessage = 'Medicine name is required.';
      return;
    }
    if (drugName.length > 255) {
      this.actionErrorMessage = 'Medicine name must be 255 characters or fewer.';
      return;
    }

    this.actionErrorMessage = '';
    this.updatingId = id;
    this.medicineService.updateMedicine(id, { drugName }).subscribe({
      next: (updatedMedicine) => {
        this.medicines.update((medicines) =>
          medicines.map((current) => current.id === id ? updatedMedicine : current));
        this.updatingId = null;
        this.cancelNameEdit();
      },
      error: (error: unknown) => {
        console.error('Failed to update medicine name:', error);
        this.updatingId = null;
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Medicine not found.'
            : error instanceof HttpErrorResponse && error.status === 409
              ? getServerErrorMessage(error) ?? 'A medicine with this name already exists.'
              : getValidationErrorMessage(error) ?? 'Unable to update medicine name. Please try again.';
      },
    });
  }

  savePrice(id: string | undefined): void {
    if (!this.canManageMedicines || id === undefined || id !== this.editingPriceId) {
      return;
    }
    if (this.updatingId !== null || this.deletingId !== null || this.editingNameId !== null) {
      return;
    }

    const price = this.priceDraft;
    if (price === null || !Number.isFinite(price)) {
      this.actionErrorMessage = 'Price is required.';
      return;
    }
    if (price < 0) {
      this.actionErrorMessage = 'Price must be zero or more.';
      return;
    }
    if (price >= 10_000_000_000) {
      this.actionErrorMessage = 'Price must be less than 10,000,000,000 rupees.';
      return;
    }
    if (Number(price.toFixed(2)) !== price) {
      this.actionErrorMessage = 'Price must have no more than two decimal places.';
      return;
    }

    this.actionErrorMessage = '';
    this.updatingId = id;
    this.medicineService.updateMedicine(id, { price }).subscribe({
      next: (updatedMedicine) => {
        this.medicines.update((medicines) =>
          medicines.map((current) => current.id === id ? updatedMedicine : current));
        this.updatingId = null;
        this.cancelPriceEdit();
      },
      error: (error: unknown) => {
        console.error('Failed to update medicine price:', error);
        this.updatingId = null;
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Medicine not found.'
            : getValidationErrorMessage(error) ?? 'Unable to update medicine price. Please try again.';
      },
    });
  }

  deleteMedicine(medicine: MedicineClass): void {
    if (!this.canManageMedicines) {
      this.actionErrorMessage = 'Only administrators and medicine profiles can delete medicines.';
      return;
    }

    if (this.deletingId !== null || this.updatingId !== null || this.isEditingField) {
      return;
    }

    const id = medicine.id;
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this medicine because its ID is missing.';
      return;
    }

    if (!window.confirm(`Delete ${medicine.drugName}? This action cannot be undone.`)) {
      return;
    }

    this.actionErrorMessage = '';
    this.deletingId = id;
    this.medicineService.deleteMedicine(id).subscribe({
      next: () => {
        this.deletingId = null;
        this.getMedicine();
      },
      error: (error: unknown) => {
        console.error('Failed to delete medicine:', error);
        this.deletingId = null;
        this.actionErrorMessage =
          error instanceof HttpErrorResponse && error.status === 404
            ? 'Medicine not found.'
            : 'Unable to delete the medicine. Please try again.';
      },
    });
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(['/home']);
  }
}
