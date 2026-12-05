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
    const authenticatedRequest = token !== null && isApiRequest
      ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : request;

    return next.handle(authenticatedRequest).pipe(
      catchError((error: unknown) => {
        const isLoginRequest = request.url.endsWith('/auth/login');
        if (error instanceof HttpErrorResponse && error.status === 401 && !isLoginRequest) {
          this.authSession.clear();
          void this.router.navigate(['/login']);
        }
        return throwError(() => error);
      }),
    );
  }
}
