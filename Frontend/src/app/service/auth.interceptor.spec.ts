import {
  HttpErrorResponse,
  HttpHandler,
  HttpRequest,
} from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { lastValueFrom, throwError } from 'rxjs';
import { vi } from 'vitest';
import { environment } from '../../environments/environment';
import { AuthInterceptor } from './auth.interceptor';
import { AuthSessionService } from './auth-session.service';

describe('AuthInterceptor', () => {
  let interceptor: AuthInterceptor;
  let getToken: ReturnType<typeof vi.fn>;
  let clear: ReturnType<typeof vi.fn>;
  let navigate: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    getToken = vi.fn(() => 'stale-token');
    clear = vi.fn();
    navigate = vi.fn().mockResolvedValue(true);

    TestBed.configureTestingModule({
      providers: [
        AuthInterceptor,
        { provide: AuthSessionService, useValue: { getToken, clear } },
        { provide: Router, useValue: { navigate } },
      ],
    });

    interceptor = TestBed.inject(AuthInterceptor);
  });

  for (const endpoint of ['/auth/login', '/auth/patient-signup']) {
    it(`does not attach a stored token or redirect on 401 for ${endpoint}`, async () => {
      const request = new HttpRequest('POST', `${environment.apiBaseUrl}${endpoint}`, {});
      let outgoingRequest: HttpRequest<unknown> | undefined;
      const next: HttpHandler = {
        handle: (outgoing) => {
          outgoingRequest = outgoing;
          return throwError(() => new HttpErrorResponse({ status: 401 }));
        },
      };

      await expect(lastValueFrom(interceptor.intercept(request, next)))
        .rejects.toMatchObject({ status: 401 });

      expect(outgoingRequest?.headers.has('Authorization')).toBe(false);
      expect(clear).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    });
  }

  it('clears the session and redirects home when an authenticated request returns 401', async () => {
    const request = new HttpRequest('GET', `${environment.apiBaseUrl}/patients/me`);
    const next: HttpHandler = {
      handle: () => throwError(() => new HttpErrorResponse({ status: 401 })),
    };

    await expect(lastValueFrom(interceptor.intercept(request, next)))
      .rejects.toMatchObject({ status: 401 });

    expect(clear).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/home']);
  });
});
