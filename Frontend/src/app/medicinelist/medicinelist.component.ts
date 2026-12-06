import { Component, computed, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { MedicineService } from '../service/medicine.service';
import { MedicineClass } from '../class/medicine.class';
import { navigateWithHandling } from '../navigation';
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
      const matchesSearch = [medicine.drugName, String(medicine.stock ?? '')]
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

  constructor(
    private medicineService: MedicineService,
    private router: Router,
    private authService: AuthService,
    private authSession: AuthSessionService,
  ) {}

  get isAdmin(): boolean {
    return this.authSession.getRole() === 'ADMIN';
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

  updateMedicine(medicine: MedicineClass): void {
    if (!this.isAdmin) {
      this.actionErrorMessage = 'Only administrators can update medicines.';
      return;
    }

    if (medicine.id === undefined) {
      this.actionErrorMessage = 'Cannot update this medicine because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    navigateWithHandling(this.router, ['/edit-medicine', medicine.id], (reason, error) => {
      if (reason === 'error') {
        console.error('Failed to open medicine editor:', error);
      }
      this.actionErrorMessage = reason === 'cancelled'
        ? 'Opening the medicine editor was cancelled.'
        : 'Unable to open the medicine editor. Please try again.';
    }, {
      state: { medicine },
    });
  }

  deleteMedicine(id: string | undefined): void {
    if (!this.isAdmin) {
      this.actionErrorMessage = 'Only administrators can delete medicines.';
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
