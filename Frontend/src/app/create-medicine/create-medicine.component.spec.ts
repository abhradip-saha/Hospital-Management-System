import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { MedicineService } from '../service/medicine.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { CreateMedicineComponent } from './create-medicine.component';

describe('CreateMedicineComponent', () => {
  let fixture: ComponentFixture<CreateMedicineComponent>;
  let component: CreateMedicineComponent;
  let createMedicine: ReturnType<typeof vi.fn>;
  let updateMedicine: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    const medicineService = {
      createMedicine: vi.fn(() => of({ id: '550e8400-e29b-41d4-a716-446655440000', drugName: 'Paracetamol', stock: 20 })),
      getMedicineById: vi.fn(() => of({ id: '550e8400-e29b-41d4-a716-446655440000', drugName: 'Paracetamol', stock: 20 })),
      updateMedicine: vi.fn(() => of({ id: '550e8400-e29b-41d4-a716-446655440000', drugName: 'Paracetamol', stock: 20 })),
    };

    await TestBed.configureTestingModule({
      declarations: [CreateMedicineComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: MedicineService, useValue: medicineService },
        { provide: AuthSessionService, useValue: { getRole: () => 'DOCTOR' } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: () => null },
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CreateMedicineComponent);
    component = fixture.componentInstance;
    createMedicine = medicineService.createMedicine;
    updateMedicine = medicineService.updateMedicine;
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('creates a medicine and returns to the medicine list', () => {
    component.medicine = { drugName: 'Paracetamol', stock: 20 };

    component.saveMedicine();

    expect(createMedicine).toHaveBeenCalledWith({
      drugName: 'Paracetamol',
      stock: 20,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/medicine']);
  });

  it('requires a medicine ID when in edit mode', () => {
    component.isEditMode = true;
    component.medicine = { id: '550e8400-e29b-41d4-a716-446655440000', drugName: 'Paracetamol', stock: 20 };

    component.saveMedicine();

    expect(updateMedicine).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('medicine ID is required');
  });

  it('shows the server conflict message when medicine creation returns 409', () => {
    createMedicine.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { message: 'Medicine record conflicts with an existing record.' },
    })));
    component.medicine = { drugName: 'Paracetamol', stock: 20 };

    component.saveMedicine();

    expect(component.errorMessage).toBe('Medicine record conflicts with an existing record.');
  });

  it('keeps the update button disabled until the medicine form changes', () => {
    component.isEditMode = true;
    component.medicineLoaded = true;
    component.medicine = { id: '550e8400-e29b-41d4-a716-446655440000', drugName: 'Paracetamol', stock: 20 };
    fixture.detectChanges();

    const submitButton = fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement;
    expect(submitButton.disabled).toBe(true);
    expect(submitButton.classList.contains('btn-primary')).toBe(true);

    const nameInput = fixture.nativeElement.querySelector('#drugName') as HTMLInputElement;
    nameInput.value = 'Ibuprofen';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(submitButton.disabled).toBe(false);
  });
});
