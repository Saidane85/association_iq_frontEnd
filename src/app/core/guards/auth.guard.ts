import { Injectable } from '@angular/core';
import { Router, CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, take, catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> {
    // For development purposes - remove in production
    const isDevelopment = true;
    if (isDevelopment) {
      console.log('Development mode: bypassing auth check');
      return of(true);
    }

    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        // If no user or not logged in, redirect to login
        if (!user || !this.authService.isLoggedIn) {
          console.log('No user or not logged in, redirecting to login');
          this.router.navigate(['/auth/login'], { 
            queryParams: { returnUrl: state.url }
          });
          return false;
        }

        // Get the required role from the route, if any
        const requiredRole = route.data['role'];
        if (!requiredRole) {
          return true;
        }

        console.log('User role:', user.role);
        console.log('Required role:', requiredRole);

        // Normalize the user's role (remove ROLE_ prefix if present)
        const userRole = user.role ? user.role.replace('ROLE_', '').toUpperCase() : '';
        const normalizedRequiredRole = requiredRole.toUpperCase();

        // Check if this is a child route and handle accordingly
        if (route.data['isChild']) {
          // For child routes, check if the customId starts with 'STD' (student/candidate)
          // and contains 'CHILD' or 'JUNIOR' in the ID
          if (userRole === normalizedRequiredRole && 
              user.customId && user.customId.startsWith('STD') && 
              (user.customId.includes('CHILD') || user.customId.includes('JUNIOR'))) {
            return true;
          }
          this.router.navigate(['/']);
          return false;
        }

        // For non-child routes, check if roles match and user is not a child
        if (userRole !== normalizedRequiredRole || 
            (userRole === 'CONDIDAT' && 
             user.customId && user.customId.startsWith('STD') && 
             (user.customId.includes('CHILD') || user.customId.includes('JUNIOR')))) {
          this.router.navigate(['/']);
          return false;
        }

        return true;
      }),
      catchError(err => {
        console.error('Error in auth guard:', err);
        return of(false);
      })
    );
  }
} 