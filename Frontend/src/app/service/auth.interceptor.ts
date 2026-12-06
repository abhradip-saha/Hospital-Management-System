import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSessionService } from './auth-session.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(
    private readonly authSession: AuthSessionService,
    private readonly router: Router,
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authSession.getToken();
    const isApiRequest =
      request.url === environment.apiBaseUrl ||
      request.url.startsWith(`${environment.apiBaseUrl}/`);
    const isPublicAuthRequest = isApiRequest && (
      request.url.endsWith('/auth/login') ||
      request.url.endsWith('/auth/patient-signup')
    );
    const authenticatedRequest = token !== null && isApiRequest && !isPublicAuthRequest
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

    return next.handle(authenticatedRequest).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401 && !isPublicAuthRequest) {
          this.authSession.clear();
          void this.router.navigate(['/login']);
        }
        return throwError(() => error);
      }),
    );
  }
}
