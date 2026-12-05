import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { PatientService } from '../service/patient.service';
import { vi } from 'vitest';
import { Admindash } from './admindash.component';

describe('Admindash', () => {
  let component: Admindash;
  let fixture: ComponentFixture<Admindash>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [Admindash],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { logout: vi.fn() } },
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
});
