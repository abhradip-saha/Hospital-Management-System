import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MedicineClass } from '../class/medicine.class';
import { MedicineService } from '../service/medicine.service';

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
  isEditMode = false;
  medicineLoaded = false;
  private medicineId: number | null = null;

  constructor(
    private medicineService: MedicineService,
    private router: Router,
    private route: ActivatedRoute,
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam === null) {
      return;
    }

    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) {
      this.isEditMode = true;
      this.errorMessage = 'Invalid medicine ID.';
      return;
    }

    this.isEditMode = true;
    this.medicineId = id;
    const navigationMedicine: unknown = window.history.state?.medicine;
    if (this.isMedicineForId(navigationMedicine, id)) {
      this.medicine = navigationMedicine;
      this.medicineLoaded = true;
      return;
    }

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
        this.errorMessage = 'Unable to load the medicine. Please try again.';
        this.isLoading = false;
      },
    });
  }

  private isMedicineForId(value: unknown, id: number): value is MedicineClass {
    return (
      typeof value === 'object' &&
      value !== null &&
      'id' in value &&
      value.id === id &&
      'drugName' in value &&
      typeof value.drugName === 'string' &&
      'stock' in value &&
      typeof value.stock === 'string'
    );
  }

  saveMedicine(): void {
    this.errorMessage = null;

    const drugName = String(this.medicine.drugName).trim();
    const stock = String(this.medicine.stock).trim();
    if (!drugName) {
      this.errorMessage = 'Medicine name is required.';
      return;
    }
    if (!/^\d+$/.test(stock)) {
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
      this.errorMessage = 'A valid medicine ID is required to update this medicine.';
      return;
    }

    saveRequest.subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/medicine']);
      },
      error: (error: unknown) => {
        console.error(`Failed to ${this.isEditMode ? 'update' : 'create'} medicine:`, error);
        this.errorMessage = `Unable to ${this.isEditMode ? 'update' : 'add'} the medicine. Please try again.`;
        this.isSaving = false;
      },
    });
  }
}
