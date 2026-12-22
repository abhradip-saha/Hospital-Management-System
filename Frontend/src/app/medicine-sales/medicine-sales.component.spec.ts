import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { MedicineClass } from '../class/medicine.class';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { MedicineService } from '../service/medicine.service';
import { MedicineSale, MedicineSalesService } from '../service/medicine-sales.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { MedicineSalesComponent } from './medicine-sales.component';

describe('MedicineSalesComponent', () => {
  let fixture: ComponentFixture<MedicineSalesComponent>;
  let component: MedicineSalesComponent;
  let createSale: ReturnType<typeof vi.fn>;
  let getSale: ReturnType<typeof vi.fn>;
  let role: 'ADMIN' | 'MEDICINE';
  let medicine: MedicineClass;
  const receipt: MedicineSale = {
    id: '550e8400-e29b-41d4-a716-446655440000',
    createdAt: '2026-12-12T08:00:00Z',
    customerName: 'Walk-in buyer',
    subtotal: 25,
    taxTotal: 1.25,
    total: 26.25,
    itemCount: 1,
    items: [{
      medicineId: 'medicine-id',
      medicineName: 'Paracetamol',
      unitPrice: 12.5,
      quantity: 2,
      gstRate: 5,
      lineSubtotal: 25,
      lineTax: 1.25,
    }],
  };

  beforeEach(async () => {
    role = 'MEDICINE';
    medicine = Object.assign(new MedicineClass(), {
      id: 'medicine-id',
      drugName: 'Paracetamol',
      stock: 10,
      price: 12.5,
      gstRate: 5,
    });
    const salesService = {
      createSale: vi.fn(() => of(receipt)),
      getSale: vi.fn(() => of(receipt)),
      getSales: vi.fn(() => of({
        content: [],
        number: 0,
        totalPages: 0,
        totalElements: 0,
        first: true,
        last: true,
      })),
      getDashboard: vi.fn(),
    };

    await TestBed.configureTestingModule({
      declarations: [MedicineSalesComponent, StaffNavbarComponent],
      imports: [CommonModule, FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: MedicineService, useValue: { getMedicines: vi.fn(() => of([medicine])) } },
        { provide: MedicineSalesService, useValue: salesService },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        {
          provide: AuthSessionService,
          useValue: { getRole: () => role, hasAnyRole: (roles: string[]) => roles.includes(role) },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MedicineSalesComponent);
    component = fixture.componentInstance;
    createSale = salesService.createSale;
    getSale = salesService.getSale;
    fixture.detectChanges();
  });

  it('provides inventory and dashboard navigation from medicine sales', () => {
    expect(fixture.nativeElement.querySelector('a[routerLink="/medicine"]')?.textContent)
      .toContain('Inventory');
    expect(fixture.nativeElement.querySelector('a[routerLink="/medicine/dashboard"]')?.textContent)
      .toContain('Dashboard');
  });

  it('hides new-sale controls from admins while keeping sales history available', () => {
    role = 'ADMIN';
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('New sale');
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Sales history');
    expect(fixture.nativeElement.textContent).toContain('Review completed medicine sales and receipts.');
  });

  it('keeps new-sale controls available to the medicine profile', () => {
    expect(fixture.nativeElement.textContent).toContain('New sale');
    expect(fixture.nativeElement.querySelector('button[type="submit"]')).not.toBeNull();
  });

  it('calculates the estimate and submits only medicine IDs and quantities', () => {
    component.cart[0].medicineId = 'medicine-id';
    component.cart[0].quantity = 2;
    component.customerName = '  Walk-in buyer  ';
    fixture.detectChanges();

    expect(component.estimatedSubtotal).toBe(25);
    expect(component.estimatedTax).toBe(1.25);
    expect(component.estimatedTotal).toBe(26.25);

    component.submitSale();

    expect(createSale).toHaveBeenCalledWith({
      customerName: 'Walk-in buyer',
      items: [{ medicineId: 'medicine-id', quantity: 2 }],
    });
    expect(component.receipt?.total).toBe(26.25);
  });

  it('prevents a sale when requested quantity exceeds available stock', () => {
    component.cart[0].medicineId = 'medicine-id';
    component.cart[0].quantity = 11;

    expect(component.canSubmitSale).toBe(false);
    component.submitSale();

    expect(createSale).not.toHaveBeenCalled();
  });

  it('disables medicines that are already present in another cart line', () => {
    component.cart[0].medicineId = 'medicine-id';
    component.addCartLine();
    fixture.detectChanges();

    const medicineOption = fixture.nativeElement.querySelectorAll('select')[1]
      .querySelector('option[value="medicine-id"]') as HTMLOptionElement;

    expect(medicineOption.disabled).toBe(true);
    expect(medicineOption.textContent).toContain('already added');
    expect(component.canSubmitSale).toBe(false);
  });

  it('opens the saved receipt from the sales table button', () => {
    component.salesPage = {
      content: [{
        id: receipt.id,
        createdAt: receipt.createdAt,
        customerName: receipt.customerName,
        subtotal: receipt.subtotal,
        taxTotal: receipt.taxTotal,
        total: receipt.total,
        itemCount: receipt.items.length,
      }],
      number: 0,
      totalPages: 1,
      totalElements: 1,
      first: true,
      last: true,
    };
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('[aria-label^="Receipt for"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(getSale).toHaveBeenCalledWith(receipt.id);
    expect(fixture.nativeElement.textContent).toContain('Medicine sale receipt');
    expect(fixture.nativeElement.textContent).toContain('Grand total');
  });
});
