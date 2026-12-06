import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { DoctorDirectoryService } from '../service/doctor-directory.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { DoctordashComponent } from './doctordash.component';

describe('DoctordashComponent', () => {
  let fixture: ComponentFixture<DoctordashComponent>;
  const doctorProfile = {
    id: 'doctor-id',
    firstName: 'Ada',
    lastName: 'Lovelace',
    age: 36,
    specialization: 'Cardiology',
    email: 'ada@example.com',
    phoneNumber: '+14155552672',
    doctorFee: 125,
    username: 'ada',
  };
  const getMyProfile = vi.fn(() => of(doctorProfile));

  beforeEach(async () => {
    getMyProfile.mockClear();

    await TestBed.configureTestingModule({
      declarations: [DoctordashComponent, StaffNavbarComponent],
      imports: [RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole: () => 'DOCTOR' } },
        { provide: DoctorDirectoryService, useValue: { getMyProfile } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DoctordashComponent);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('shows the signed-in doctor profile instead of the current patient list', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(getMyProfile).toHaveBeenCalledOnce();
    expect(fixture.nativeElement.textContent).toContain('My profile');
    expect(fixture.nativeElement.textContent).toContain('Ada Lovelace');
    expect(fixture.nativeElement.textContent).toContain('Cardiology');
    expect(fixture.nativeElement.querySelector('a[routerLink="/doctor/edit-profile"]')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Current Patients');
  });
});
