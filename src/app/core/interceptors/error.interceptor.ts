import { Injectable } from '@angular/core';
import { HttpRequest, HttpHandler, HttpEvent, HttpInterceptor, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Log error details for debugging
        console.error('HTTP Interceptor caught error:', {
          url: error.url,
          status: error.status,
          statusText: error.statusText,
          error: error.error,
          message: error.message
        });

        // Handle 401 Unauthorized
        if (error.status === 401) {
          this.authService.logout().subscribe();
          this.router.navigate(['/auth/login']);
          return throwError(() => new Error('Session expired. Please login again.'));
        }

        // Handle 403 Forbidden
        if (error.status === 403) {
          const errorMessage = error.error?.message || error.message || '';
          if (errorMessage.includes('Password reset required') || 
              errorMessage.includes('password reset')) {
            console.log('Password reset required error encountered, passing to login component');
            return throwError(() => new Error('Password reset required'));
          }
          return throwError(() => new Error(errorMessage || 'Access denied'));
        }

        // Preserve original error for other status codes (e.g., 400, 500)
        return throwError(() => error);
      })
    );
  }
}