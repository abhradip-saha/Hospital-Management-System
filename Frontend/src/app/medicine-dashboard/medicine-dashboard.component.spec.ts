import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { MedicineSalesService } from '../service/medicine-sales.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { MedicineDashboardComponent } from './medicine-dashboard.component';

describe('MedicineDashboardComponent', () => {
  let fixture: ComponentFixture<MedicineDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [MedicineDashboardComponent, StaffNavbarComponent],
      imports: [CommonModule, RouterModule.forRoot([])],
      providers: [
        {
          provide: MedicineSalesService,
          useValue: {
            getDashboard: () => of({
              medicineCount: 4,
              stockUnitCount: 25,
              outOfStockCount: 1,
              todaySaleCount: 2,
              todaySalesTotal: 26.25,
              todayTaxTotal: 1.25,
              recentSales: [],
            }),
          },
        },
        { provide: AuthService, useValue: { logout: () => undefined } },
        {
          provide: AuthSessionService,
          useValue: { getRole: () => 'MEDICINE', hasAnyRole: () => true },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MedicineDashboardComponent);
    fixture.detectChanges();
  });

  it('shows the sales and inventory summary with links to medicine workflows', () => {
    expect(fixture.nativeElement.textContent).toContain('Medicine dashboard');
    expect(fixture.nativeElement.textContent).toContain('26.25');
    expect(fixture.nativeElement.textContent).toContain('Out of stock');
    expect(fixture.nativeElement.querySelector('a[routerLink="/medicine/sales"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('a[routerLink="/medicine"]')).not.toBeNull();
  });
});
