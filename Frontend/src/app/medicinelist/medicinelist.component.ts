import { Component, signal } from '@angular/core';
import { MedicineService } from '../service/medicine.service';
import { MedicineClass } from '../class/medicine.class';
import { Router } from '@angular/router';

@Component({
  selector: 'app-medicinelist.component',
  standalone: false,
  templateUrl: './medicinelist.component.html',
  styleUrl: './medicinelist.component.css',
})
export class MedicinelistComponent {

  medicines = signal<MedicineClass[]>([]);
  actionErrorMessage = '';

  constructor(
    private medicineService: MedicineService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.getMedicine();
  }


  getMedicine(){
    this.medicineService.getMedicines().subscribe((data) => {
      this.medicines.set(data);
    });
  }

  updateMedicine(medicine: MedicineClass): void {
    if (medicine.id === undefined) {
      this.actionErrorMessage = 'Cannot update this medicine because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.router.navigate(['/edit-medicine', medicine.id], {
      state: { medicine },
    });
  }

  deleteMedicine(id: number | undefined): void {
    if (id === undefined) {
      this.actionErrorMessage = 'Cannot delete this medicine because its ID is missing.';
      return;
    }

    this.actionErrorMessage = '';
    this.medicineService.deleteMedicine(id).subscribe({
      next: () => this.getMedicine(),
      error: (error: unknown) => {
        console.error('Failed to delete medicine:', error);
        this.actionErrorMessage = 'Unable to delete the medicine. Please try again.';
      },
    });
  }
}
