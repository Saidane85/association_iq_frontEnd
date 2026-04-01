import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable, of } from 'rxjs';
import { map, take, catchError } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> {
    // For development purposes - remove in production
    const isDevelopment = false;
    if (isDevelopment) {
      console.log('Development mode: bypassing role check');
      return of(true);
    }

    return this.authService.currentUser$.pipe(
      take(1),
      map(user => {
        if (!user || !this.authService.isLoggedIn) {
          console.log('No user or not logged in, redirecting to login');
          this.router.navigate(['/auth/login'], {
            queryParams: { returnUrl: state.url }
          });
          return false;
        }

        const requiredRoles = route.data['roles'] as string[];
        if (!requiredRoles || requiredRoles.length === 0) {
          return true;
        }

        console.log('User role:', user.role);
        console.log('Required roles:', requiredRoles);

        const userRole = user.role ? user.role.replace('ROLE_', '').toUpperCase() : '';
        
        if (!userRole || !requiredRoles.includes(userRole)) {
          console.log('User role not in required roles');
          // Redirect to appropriate dashboard based on user's role
          if (userRole) {
            this.router.navigate(['/dashboard', userRole.toLowerCase()]);
          } else {
            this.router.navigate(['/dashboard']);
          }
          return false;
        }

        return true;
      }),
      catchError(err => {
        console.error('Error in role guard:', err);
        return of(false);
      })
    );
  }
} 