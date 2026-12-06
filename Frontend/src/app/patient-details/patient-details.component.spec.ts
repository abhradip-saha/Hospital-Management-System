import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { PatientDetailsComponent } from './patient-details.component';

describe('PatientDetailsComponent', () => {
  let component: PatientDetailsComponent;
  let fixture: ComponentFixture<PatientDetailsComponent>;
  let navigate: ReturnType<typeof vi.fn>;
  let role: 'ADMIN' | 'DOCTOR';

  beforeEach(async () => {
    navigate = vi.fn().mockResolvedValue(true);
    role = 'ADMIN';

    await TestBed.configureTestingModule({
      declarations: [PatientDetailsComponent, StaffNavbarComponent],
      imports: [RouterModule.forRoot([])],
      providers: [
        {
          provide: PatientService,
          useValue: {
            getPatientById: vi.fn(() => of(new Patient())),
          },
        },
        {
          provide: AuthSessionService,
          useValue: {
            getRole: () => role,
            getHomeRoute: () => role === 'ADMIN' ? '/admin' : '/doctor',
          },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (name: string) => name === 'id' ? '550e8400-e29b-41d4-a716-446655440000' : null,
              },
            },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientDetailsComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('returns admins to the admin dashboard', () => {
    fixture.detectChanges();
    component.goToDashboard();
    expect(navigate).toHaveBeenCalledWith(['/admin']);
  });

  it('returns doctors to their profile dashboard', () => {
    role = 'DOCTOR';
    fixture.detectChanges();
    component.goToDashboard();
    expect(navigate).toHaveBeenCalledWith(['/doctor']);
  });
});
