import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Patient } from '../class/patient.class';
import { PatientService } from '../service/patient.service';
import { PatientFormComponent } from './patient-form.component';

describe('PatientFormComponent', () => {
  let fixture: ComponentFixture<PatientFormComponent>;
  let component: PatientFormComponent;
  let returnTo: string | null;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    returnTo = null;
    navigate = vi.fn().mockResolvedValue(true);

    await TestBed.configureTestingModule({
      declarations: [PatientFormComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        {
          provide: PatientService,
          useValue: { createPatient: vi.fn(() => of(new Patient())) },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: { get: () => null },
              queryParamMap: {
                get: (name: string) => name === 'returnTo' ? returnTo : null,
              },
            },
          },
        },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientFormComponent);
    component = fixture.componentInstance;
  });

  it('returns to the doctor dashboard after creating a patient from there', () => {
    returnTo = '/doctor';
    fixture.detectChanges();

    component.savePatient();

    expect(navigate).toHaveBeenCalledWith(['/doctor']);
  });

  it('returns to the admin dashboard when no return destination is provided', () => {
    fixture.detectChanges();

    component.savePatient();

    expect(navigate).toHaveBeenCalledWith(['/admin']);
  });
});
