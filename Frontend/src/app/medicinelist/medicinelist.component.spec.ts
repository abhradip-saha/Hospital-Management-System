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
  let role: 'ADMIN' | 'DOCTOR';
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
        { provide: AuthSessionService, useValue: { getRole: () => role } },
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

  it('lets doctors view medicines but hides and blocks all medicine changes', () => {
    const medicine = Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 20,
    });
    getMedicines.mockReturnValue(of([medicine]));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Paracetamol');
    expect(fixture.nativeElement.querySelector('a[routerLink="/create-medicine"]')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Managed by an administrator');
    expect(fixture.nativeElement.textContent).not.toContain('Update');
    expect(fixture.nativeElement.textContent).not.toContain('Delete');
    expect(fixture.nativeElement.querySelector('th')?.textContent).toContain('Medicine');
    expect(fixture.nativeElement.querySelectorAll('th').length).toBe(2);

    component.updateMedicine(medicine);
    component.deleteMedicine(medicine.id);

    expect(updateMedicine).not.toHaveBeenCalled();
    expect(deleteMedicine).not.toHaveBeenCalled();
  });

  it('shows medicine management controls to administrators', () => {
    role = 'ADMIN';
    getMedicines.mockReturnValue(of([Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 20,
    })]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a[routerLink="/create-medicine"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Update');
    expect(fixture.nativeElement.textContent).toContain('Delete');
  });
});
