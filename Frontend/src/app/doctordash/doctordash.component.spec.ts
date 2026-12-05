import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../service/auth.service';
import { PatientService } from '../service/patient.service';
import { DoctordashComponent } from './doctordash.component';

describe('DoctordashComponent', () => {
  let component: DoctordashComponent;
  let fixture: ComponentFixture<DoctordashComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DoctordashComponent],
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

    fixture = TestBed.createComponent(DoctordashComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
