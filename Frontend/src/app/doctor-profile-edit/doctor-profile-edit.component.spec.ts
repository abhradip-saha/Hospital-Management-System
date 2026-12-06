import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { AuthSessionService } from '../service/auth-session.service';
import { DoctorDirectoryService, DoctorProfile } from '../service/doctor-directory.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { DoctorProfileEditComponent } from './doctor-profile-edit.component';

describe('DoctorProfileEditComponent', () => {
  let fixture: ComponentFixture<DoctorProfileEditComponent>;
  let component: DoctorProfileEditComponent;
  let updateMyProfile: ReturnType<typeof vi.fn>;
  let router: Router;
  const profile: DoctorProfile = {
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

  beforeEach(async () => {
    updateMyProfile = vi.fn(() => of(profile));

    await TestBed.configureTestingModule({
      declarations: [DoctorProfileEditComponent, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        {
          provide: DoctorDirectoryService,
          useValue: {
            getMyProfile: vi.fn(() => of(profile)),
            updateMyProfile,
          },
        },
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole: () => 'DOCTOR' } },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(DoctorProfileEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('keeps the username locked and offers a cancel route', () => {
    expect((fixture.nativeElement.querySelector('#doctor-username') as HTMLInputElement).disabled).toBe(true);
    expect((fixture.nativeElement.querySelector('#doctor-fee') as HTMLInputElement).disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('a[routerLink="/doctor"]')).not.toBeNull();
  });

  it('updates editable profile details and returns to the profile page', () => {
    component.profile!.firstName = 'Augusta';
    component.profile!.phoneNumber = '4155552672';
    component.profile!.doctorFee = 175;

    component.saveProfile();

    expect(updateMyProfile).toHaveBeenCalledWith({
      firstName: 'Augusta',
      lastName: 'Lovelace',
      age: 36,
      specialization: 'Cardiology',
      email: 'ada@example.com',
      phoneNumber: '+14155552672',
      doctorFee: 175,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/doctor']);
  });
});
