import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { MedicineService } from '../service/medicine.service';
import { MedicineSalesService } from '../service/medicine-sales.service';
import { MedicineWorkspaceModule } from './medicine-workspace.module';

@Component({
  selector: 'app-routing-test-host',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet></router-outlet>',
})
class RoutingTestHostComponent {}

describe('Medicine workspace routes', () => {
  let fixture: ComponentFixture<RoutingTestHostComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        RoutingTestHostComponent,
        RouterModule.forRoot([
          {
            path: 'medicine',
            loadChildren: () => Promise.resolve(MedicineWorkspaceModule),
          },
        ]),
      ],
      providers: [
        {
          provide: AuthSessionService,
          useValue: {
            isAuthenticated: () => true,
            getRole: () => 'MEDICINE',
            hasAnyRole: (roles: string[]) => roles.includes('MEDICINE'),
            getHomeRoute: () => '/medicine/dashboard',
          },
        },
        { provide: AuthService, useValue: { logout: () => undefined } },
        { provide: MedicineService, useValue: { getMedicines: () => of([]) } },
        {
          provide: MedicineSalesService,
          useValue: {
            getDashboard: () => of({
              medicineCount: 0,
              stockUnitCount: 0,
              outOfStockCount: 0,
              todaySaleCount: 0,
              todaySalesTotal: 0,
              todayTaxTotal: 0,
              recentSales: [],
            }),
            getSales: () => of({
              content: [],
              number: 0,
              totalPages: 0,
              totalElements: 0,
              first: true,
              last: true,
            }),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(RoutingTestHostComponent);
    router = TestBed.inject(Router);
  });

  it('renders the dashboard and sales pages through their medicine routes', async () => {
    await router.navigateByUrl('/medicine/dashboard');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Medicine dashboard');

    await router.navigateByUrl('/medicine/sales');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Medicine sales');
    expect(fixture.nativeElement.textContent).toContain('New sale');
  });
});
