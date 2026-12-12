import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { MedicineService } from '../service/medicine.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { CreateMedicineComponent } from './create-medicine.component';

describe('CreateMedicineComponent', () => {
  let fixture: ComponentFixture<CreateMedicineComponent>;
  let component: CreateMedicineComponent;
  let createMedicine: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    const medicineService = {
      createMedicine: vi.fn(() => of({
        id: '550e8400-e29b-41d4-a716-446655440000',
        drugName: 'Paracetamol',
        stock: 20,
        price: 12.5,
      })),
    };

    await TestBed.configureTestingModule({
      declarations: [CreateMedicineComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: MedicineService, useValue: medicineService },
        { provide: AuthService, useValue: { logout: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateMedicineComponent);
    component = fixture.componentInstance;
    createMedicine = medicineService.createMedicine;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('creates a medicine with price and returns to the medicine list', () => {
    component.medicine = { drugName: 'Paracetamol', stock: 20, price: 12.5 };

    component.saveMedicine();

    expect(createMedicine).toHaveBeenCalledWith({
      drugName: 'Paracetamol',
      stock: 20,
      price: 12.5,
      gstRate: 0,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/medicine']);
  });

  it('requires a medicine price', () => {
    component.medicine = { drugName: 'Paracetamol', stock: 20, price: null };

    component.saveMedicine();

    expect(createMedicine).not.toHaveBeenCalled();
    expect(component.errorMessage).toBe('Price is required.');
  });

  it('shows the server conflict message when medicine creation returns 409', () => {
    createMedicine.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Medicine record conflicts with an existing record.' },
    })));
    component.medicine = { drugName: 'Paracetamol', stock: 20, price: 12.5 };

    component.saveMedicine();

    expect(component.errorMessage).toBe('Medicine record conflicts with an existing record.');
  });

  it('renders the required price field', () => {
    const priceInput = fixture.nativeElement.querySelector('#price') as HTMLInputElement;

    expect(priceInput).not.toBeNull();
    expect(priceInput.required).toBe(true);
    expect(priceInput.step).toBe('0.01');
  });
});
