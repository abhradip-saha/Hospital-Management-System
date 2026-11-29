import { Component } from '@angular/core';
import { Router } from '@angular/router';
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

  constructor(
    private medicineService: MedicineService,
    private router: Router,
  ) {}

  saveMedicine(): void {
    this.errorMessage = null;
    this.isSaving = true;

    this.medicineService.createMedicine(this.medicine).subscribe({
      next: () => {
        this.isSaving = false;
        this.router.navigate(['/medicine']);
      },
      error: (error: unknown) => {
        console.error('Failed to create medicine:', error);
        this.errorMessage = 'Unable to add the medicine. Please try again.';
        this.isSaving = false;
      },
    });
  }
}
