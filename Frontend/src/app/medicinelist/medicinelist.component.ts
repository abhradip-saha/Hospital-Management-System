import { Component, signal } from '@angular/core';
import { MedicineService } from '../service/medicine.service';
import { MedicineClass } from '../class/medicine.class';

@Component({
  selector: 'app-medicinelist.component',
  standalone: false,
  templateUrl: './medicinelist.component.html',
  styleUrl: './medicinelist.component.css',
})
export class MedicinelistComponent {

  medicines = signal<MedicineClass[]>([]);
  actionErrorMessage = '';

  constructor(private medicineService: MedicineService) {
  }

  ngOnInit(): void {
    this.getMedicine();
  }


  getMedicine(){
    this.medicineService.getMedicines().subscribe((data) => {
      this.medicines.set(data);
    });
  }
}
