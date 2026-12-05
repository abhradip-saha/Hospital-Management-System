import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AdminDoctorsListComponent } from './admin-doctors-list.component';
import { AdminDoctorService } from '../service/admin-doctor.service';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';

describe('AdminDoctorsListComponent', () => {
  let fixture: ComponentFixture<AdminDoctorsListComponent>;
  let getDoctors: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const doctorService = { getDoctors: vi.fn() };
    getDoctors = doctorService.getDoctors;
    getDoctors.mockReturnValue(of([{
      id: 'doctor-id',
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      username: 'doctor1',
    }]));

    await TestBed.configureTestingModule({
      declarations: [AdminDoctorsListComponent, StaffNavbarComponent],
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: AdminDoctorService, useValue: doctorService },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole: () => 'ADMIN' } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDoctorsListComponent);
  });

  it('loads doctor profiles in the directory', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(getDoctors).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.querySelector('.navbar-toggler')?.getAttribute('aria-controls'))
      .toBe('staffNavigation');
    expect(fixture.nativeElement.querySelector('#staffNavigation a[routerLink="/appointmentlist"]'))
      .not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ada Lovelace');
    expect(fixture.nativeElement.textContent).toContain('Cardiology');
    expect(fixture.nativeElement.textContent).toContain('doctor1');
  });
});
