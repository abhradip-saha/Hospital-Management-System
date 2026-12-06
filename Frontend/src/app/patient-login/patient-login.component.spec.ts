import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { LoginComponent } from '../doclogin/doclogin.component';
import { PatientLoginComponent } from './patient-login.component';

describe('PatientLoginComponent', () => {
  let fixture: ComponentFixture<PatientLoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [LoginComponent, PatientLoginComponent],
      imports: [FormsModule, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: { login: () => of({}) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PatientLoginComponent);
    fixture.detectChanges();
  });

  it('renders the patient login experience', () => {
    expect(fixture.nativeElement.querySelector('.doctor-login-badge')?.textContent)
      .toContain('PATIENT LOGIN');
    expect(fixture.nativeElement.querySelector('.doctor-login-welcome h1')?.textContent)
      .toContain('patient portal');
  });
});
