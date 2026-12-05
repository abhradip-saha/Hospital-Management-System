import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { MedicineService } from '../service/medicine.service';
import { MedicinelistComponent } from './medicinelist.component';

describe('MedicinelistComponent', () => {
  let component: MedicinelistComponent;
  let fixture: ComponentFixture<MedicinelistComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MedicinelistComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
        {
          provide: MedicineService,
          useValue: {
            getMedicines: vi.fn(() => of([])),
            deleteMedicine: vi.fn(() => of({ deleted: true })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MedicinelistComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
