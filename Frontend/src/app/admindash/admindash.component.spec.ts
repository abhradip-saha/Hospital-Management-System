import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { PatientService } from '../service/patient.service';
import { AuthSessionService } from '../service/auth-session.service';
import { StaffNavbarComponent } from '../staff-navbar/staff-navbar.component';
import { vi } from 'vitest';
import { Admindash } from './admindash.component';

describe('Admindash', () => {
  let component: Admindash;
  let fixture: ComponentFixture<Admindash>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Admindash, StaffNavbarComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
        { provide: AuthSessionService, useValue: { getRole: () => 'ADMIN' } },
        {
          provide: PatientService,
          useValue: {
            getPatientList: vi.fn(() => of([])),
            deletePatient: vi.fn(() => of({ deleted: true })),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Admindash);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows a clear empty state instead of an empty table', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No patients found.');
  });
});
