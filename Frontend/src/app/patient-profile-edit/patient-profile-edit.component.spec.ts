import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Patient } from '../class/patient.class';
import { AuthService } from '../service/auth.service';
import { PatientService } from '../service/patient.service';
import { PatientProfileEditComponent } from './patient-profile-edit.component';

describe('PatientProfileEditComponent', () => {
  let component: PatientProfileEditComponent;
  let fixture: ComponentFixture<PatientProfileEditComponent>;
  let updateMyProfile: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    const profile = new Patient();
    profile.id = 'patient-id';
    profile.name = 'Casey Patient';
    profile.age = 32;
    profile.blood = 'O+';
    profile.email = null;
    profile.phoneNumber = '+14155552671';
    profile.username = 'casey';
    updateMyProfile = vi.fn(() => of(profile));

    await TestBed.configureTestingModule({
      declarations: [PatientProfileEditComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        {
          provide: PatientService,
          useValue: {
            getMyProfile: vi.fn(() => of(profile)),
            updateMyProfile,
          },
        },
        { provide: AuthService, useValue: { logout: vi.fn() } },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(PatientProfileEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('keeps the login username locked and provides a cancel route', () => {
    const username = fixture.nativeElement.querySelector('#profile-username') as HTMLInputElement;
    expect(username.value).toBe('casey');
    expect(username.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('a[routerLink="/patient"]')).not.toBeNull();
  });

  it('updates profile fields and redirects to the profile view after saving', () => {
    component.profile!.name = 'Casey Updated';
    component.profile!.age = 33;
    component.profile!.blood = 'A+';
    component.profile!.email = 'casey@example.com';
    component.profile!.phoneNumber = '4155552672';

    component.saveProfile();

    expect(updateMyProfile).toHaveBeenCalledWith({
      name: 'Casey Updated',
      age: 33,
      blood: 'A+',
      email: 'casey@example.com',
      phoneNumber: '+14155552672',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/patient']);
  });
});
