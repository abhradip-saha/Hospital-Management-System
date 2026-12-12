import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { MedicineService } from '../service/medicine.service';
import { AuthSessionService } from '../service/auth-session.service';
import { MedicineClass } from '../class/medicine.class';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { MedicinelistComponent } from './medicinelist.component';

describe('MedicinelistComponent', () => {
  let component: MedicinelistComponent;
  let fixture: ComponentFixture<MedicinelistComponent>;
  let role: 'ADMIN' | 'DOCTOR' | 'MEDICINE';
  let getMedicines: ReturnType<typeof vi.fn>;
  let updateMedicine: ReturnType<typeof vi.fn>;
  let deleteMedicine: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    role = 'DOCTOR';
    const medicineService = {
      getMedicines: vi.fn(() => of([] as MedicineClass[])),
      updateMedicine: vi.fn(() => of(new MedicineClass())),
      deleteMedicine: vi.fn(() => of({ deleted: true })),
    };
    getMedicines = medicineService.getMedicines;
    updateMedicine = medicineService.updateMedicine;
    deleteMedicine = medicineService.deleteMedicine;

    await TestBed.configureTestingModule({
      declarations: [MedicinelistComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
        {
          provide: AuthSessionService,
          useValue: {
            getRole: () => role,
            hasAnyRole: (roles: string[]) => roles.includes(role),
          },
        },
        { provide: MedicineService, useValue: medicineService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MedicinelistComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows a clear empty state instead of an empty table', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No medicines found.');
  });

  it('lets doctors view stock status but hides and blocks all medicine changes', () => {
    const availableMedicine = Object.assign(new MedicineClass(), {
      id: 'available-medicine-id',
      drugName: 'Paracetamol',
      stock: 20,
      price: 12.5,
    });
    const unavailableMedicine = Object.assign(new MedicineClass(), {
      id: 'unavailable-medicine-id',
      drugName: 'Ibuprofen',
      stock: 0,
      price: 8.5,
    });
    getMedicines.mockReturnValue(of([availableMedicine, unavailableMedicine]));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Paracetamol');
    expect(fixture.nativeElement.textContent).toContain('In stock');
    expect(fixture.nativeElement.textContent).toContain('Out of stock');
    expect(fixture.nativeElement.textContent).toContain('12.50');
    expect(fixture.nativeElement.textContent).not.toContain('20');
    expect(fixture.nativeElement.querySelector('a[routerLink="/create-medicine"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Update');
    expect(fixture.nativeElement.textContent).not.toContain('Delete');
    expect(fixture.nativeElement.querySelector('[aria-label="Increase stock for Paracetamol"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Decrease stock for Paracetamol"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Edit name for Paracetamol"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Edit price for Paracetamol"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('th')?.textContent).toContain('Medicine');
    expect(fixture.nativeElement.querySelectorAll('th').length).toBe(3);

    component.adjustStock(availableMedicine, 1);
    component.deleteMedicine(availableMedicine);

    expect(updateMedicine).not.toHaveBeenCalled();
    expect(deleteMedicine).not.toHaveBeenCalled();
  });

  it('shows medicine management controls to administrators', () => {
    role = 'ADMIN';
    getMedicines.mockReturnValue(of([Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 20,
      price: 12.5,
    })]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[routerLink="/create-medicine"]')).not.toBeNull();
    const headers = fixture.nativeElement.querySelectorAll('th') as NodeListOf<Element>;
    expect(Array.from(headers, (header) => header.textContent?.trim()))
      .toEqual(['Medicine', 'Stock', 'Price', 'Action']);
    expect(fixture.nativeElement.textContent).not.toContain('Update');
    expect(fixture.nativeElement.textContent).toContain('Delete');
    expect(fixture.nativeElement.querySelector('[aria-label="Increase stock for Paracetamol"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Edit name for Paracetamol"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[aria-label="Edit price for Paracetamol"]')).not.toBeNull();
  });

  it('shows medicine management controls to the medicine profile', () => {
    role = 'MEDICINE';
    getMedicines.mockReturnValue(of([Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 20,
      price: 12.5,
    })]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[routerLink="/create-medicine"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Update');
    expect(fixture.nativeElement.textContent).toContain('Delete');
  });

  it('updates stock with plus and minus controls and disables minus at zero', () => {
    role = 'MEDICINE';
    const medicine = Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 1,
      price: 12.5,
    });
    getMedicines.mockReturnValue(of([medicine]));
    updateMedicine.mockReturnValue(of(Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 0,
      price: 12.5,
    })));
    fixture.detectChanges();

    const decreaseButton = fixture.nativeElement.querySelector(
      '[aria-label="Decrease stock for Paracetamol"]',
    ) as HTMLButtonElement;
    const increaseButton = fixture.nativeElement.querySelector(
      '[aria-label="Increase stock for Paracetamol"]',
    ) as HTMLButtonElement;
    expect(decreaseButton.disabled).toBe(false);
    expect(increaseButton.disabled).toBe(false);

    decreaseButton.click();
    fixture.detectChanges();

    expect(updateMedicine).toHaveBeenCalledWith('medicine-id', { stock: 0 });
    expect(fixture.nativeElement.querySelector('[aria-label="Stock quantity"]')?.textContent).toBe('0');
    expect((fixture.nativeElement.querySelector(
      '[aria-label="Decrease stock for Paracetamol"]',
    ) as HTMLButtonElement).disabled).toBe(true);

    increaseButton.click();

    expect(updateMedicine).toHaveBeenLastCalledWith('medicine-id', { stock: 1 });
  });

  it('lets medicine managers edit the price inline', () => {
    role = 'MEDICINE';
    const medicine = Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 10,
      price: 12.5,
    });
    getMedicines.mockReturnValue(of([medicine]));
    updateMedicine.mockReturnValue(of(Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 10,
      price: 15.75,
    })));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[aria-label="Edit price for Paracetamol"]').click();
    fixture.detectChanges();
    const priceInput = fixture.nativeElement.querySelector('[aria-label="Price in rupees"]') as HTMLInputElement;
    expect(priceInput).not.toBeNull();
    priceInput.value = '15.75';
    priceInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[aria-label="Save price for Paracetamol"]').click();
    fixture.detectChanges();

    expect(updateMedicine).toHaveBeenCalledWith('medicine-id', { price: 15.75 });
    expect(fixture.nativeElement.textContent).toContain('15.75');
    expect(fixture.nativeElement.querySelector('[aria-label="Price in rupees"]')).toBeNull();
  });

  it('lets medicine managers edit the name inline', () => {
    role = 'ADMIN';
    const medicine = Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 10,
      price: 12.5,
    });
    getMedicines.mockReturnValue(of([medicine]));
    updateMedicine.mockReturnValue(of(Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Ibuprofen Plus',
      stock: 10,
      price: 12.5,
    })));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('[aria-label="Edit name for Paracetamol"]').click();
    fixture.detectChanges();
    const nameInput = fixture.nativeElement.querySelector('[aria-label="Medicine name"]') as HTMLInputElement;
    expect(nameInput).not.toBeNull();
    nameInput.value = 'Ibuprofen Plus';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[aria-label="Save name for Paracetamol"]').click();
    fixture.detectChanges();

    expect(updateMedicine).toHaveBeenCalledWith('medicine-id', { drugName: 'Ibuprofen Plus' });
    expect(fixture.nativeElement.textContent).toContain('Ibuprofen Plus');
    expect(fixture.nativeElement.querySelector('[aria-label="Medicine name"]')).toBeNull();
  });

  it('asks before deleting a medicine and skips deletion when canceled', () => {
    role = 'ADMIN';
    const medicine = Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 10,
      price: 12.5,
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.deleteMedicine(medicine);

    expect(confirm).toHaveBeenCalledWith('Delete Paracetamol? This action cannot be undone.');
    expect(deleteMedicine).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
});
