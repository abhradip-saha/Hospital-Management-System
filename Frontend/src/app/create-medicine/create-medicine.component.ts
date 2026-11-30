import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { MedicineService } from '../service/medicine.service';

@Component({
  selector: 'app-create-medicine',
  standalone: false,
  templateUrl: './create-medicine.component.html',
})
export class CreateMedicineComponent {
  medicine = {
    drugName: '',
    stock: '',
  };
  errorMessage: string | null = null;
  isSaving = false;
  isEditMode = false;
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
    if (typeof navigationMedicine === 'object' && navigationMedicine !== null) {
      this.medicine = navigationMedicine as { drugName: string; stock: string };
      return;
    }

    this.medicineService.getMedicineById(id).subscribe({
      next: (medicine) => {
        this.medicine = {
          drugName: medicine.drugName,
          stock: medicine.stock,
        };
      },
      error: (error: unknown) => {
        console.error('Failed to load medicine:', error);
        this.errorMessage = 'Unable to load the medicine. Please try again.';
      },
    });
  }

  saveMedicine(): void {
    this.errorMessage = null;
    this.isSaving = true;

    const saveRequest = this.isEditMode
      ? this.medicineId === null
        ? null
        : this.medicineService.updateMedicine(this.medicineId, this.medicine)
      : this.medicineService.createMedicine(this.medicine);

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
