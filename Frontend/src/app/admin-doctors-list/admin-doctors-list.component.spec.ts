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
  let deleteDoctor: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    const doctorService = {
      getDoctors: vi.fn(),
      deleteDoctor: vi.fn(() => of(void 0)),
    };
    getDoctors = doctorService.getDoctors;
    deleteDoctor = doctorService.deleteDoctor;
    getDoctors.mockReturnValue(of([{
      id: 'doctor-id',
      firstName: 'Ada',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552671',
      doctorFee: 125,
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
    expect(fixture.nativeElement.querySelector('#staffNavigation a[href="/appointmentlist"]'))
      .not.toBeNull();
    expect(fixture.nativeElement.querySelector('a[href="/admin/doctors/doctor-id/edit"]'))
      .not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ada Lovelace');
    expect(fixture.nativeElement.textContent).toContain('Cardiology');
    expect(fixture.nativeElement.textContent).toContain('doctor1');
  });

  it('confirms and removes a doctor profile and its account from the list', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.deleteDoctor(fixture.componentInstance.doctors()[0]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(confirm).toHaveBeenCalledOnce();
    expect(deleteDoctor).toHaveBeenCalledWith('doctor-id');
    expect(fixture.componentInstance.doctors()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('Doctor Ada Lovelace was deleted.');
    confirm.mockRestore();
  });
});
