import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MedicineService } from '../service/medicine.service';
import { MedicineClass } from '../class/medicine.class';
import { Router } from '@angular/router';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';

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

  constructor(
    private medicineService: MedicineService,
    private router: Router,
    private authService: AuthService,
    private authSession: AuthSessionService,
  ) {}

  get canManageMedicines(): boolean {
    return this.authSession.hasAnyRole(['ADMIN', 'MEDICINE']);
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

  adjustStock(medicine: MedicineClass, amount: 1 | -1): void {
    if (!this.canManageMedicines) {
      this.actionErrorMessage = 'Only administrators and medicine profiles can update medicine stock.';
      return;
    }

    if (medicine.id === undefined) {
      this.actionErrorMessage = 'Cannot update stock because this medicine ID is missing.';
      return;
    }

    if (this.updatingId !== null || this.deletingId !== null) {
      return;
    }

    const stock = Number(medicine.stock);
    if (!Number.isInteger(stock) || stock < 0 || (amount < 0 && stock === 0)) {
      return;
    }

    const nextStock = stock + amount;
    this.actionErrorMessage = '';
    this.updatingId = medicine.id;
    this.medicineService.updateMedicine(medicine.id, { stock: nextStock }).subscribe({
      next: (updatedMedicine) => {
        this.medicines.update((medicines) =>
          medicines.map((current) => current.id === updatedMedicine.id ? updatedMedicine : current));
        this.updatingId = null;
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

  deleteMedicine(id: string | undefined): void {
    if (!this.canManageMedicines) {
      this.actionErrorMessage = 'Only administrators and medicine profiles can delete medicines.';
      return;
    }

    if (this.deletingId !== null || this.updatingId !== null) {
      return;
    }

    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this medicine because its ID is missing.';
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
    void this.router.navigate(['/login']);
  }
}
