import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/core/services/auth.service';
import { NavigationConfig, NavigationService } from 'src/app/core/services/navigation.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})
export class AdminLayoutComponent {
navigation$: Observable<NavigationConfig>;
  isSidebarOpen = true;
  currentUser$ = this.authService.currentUser$;
  currentUserRole: string | null = null;
  private userSubscription: import('rxjs').Subscription | null = null;
  private navigationInitialized = false;

  constructor(
    private navigationService: NavigationService,
    private authService: AuthService,
    private router: Router
  ) {
    this.navigation$ = this.navigationService.getNavigation();
  }

ngOnInit(): void {
  this.userSubscription = this.currentUser$.subscribe(user => {
    if (user && user.role) {
      this.currentUserRole = user.role;

      // Restrict to admin only
      if (user.role !== 'ADMIN') {
        console.log('Non-admin user detected, redirecting...');
        this.redirectToRoleDashboard(user.role);
        return;
      }

      if (!this.navigationInitialized) {
        console.log('Initializing admin navigation for role:', user.role);
        this.navigationService.updateNavigation(user.role);
        this.navigationInitialized = true;
      }
    } else {
      // Handle no user or role
      const storedUser = localStorage.getItem('currentUser');
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        try {
          const parsedUser = JSON.parse(storedUser);
          if (parsedUser && parsedUser.role) {
            if (parsedUser.role !== 'ADMIN') {
              console.log('Non-admin stored user, redirecting to role dashboard:', parsedUser.role);
              this.redirectToRoleDashboard(parsedUser.role);
              return;
            }
            this.navigationService.updateNavigation(parsedUser.role);
            this.navigationInitialized = true;
          } else {
            console.log('No valid role in stored user, redirecting to login');
            this.router.navigate(['/auth/login']);
          }
        } catch (error) {
          console.error('Error parsing stored user:', error);
          this.router.navigate(['/auth/login']);
        }
      } else {
        console.log('No user in localStorage, redirecting to login');
        this.router.navigate(['/auth/login']);
      }
    }
  });
}

// New method to redirect based on role
private redirectToRoleDashboard(role: string): void {
  const roleLower = role.toLowerCase();
  const redirectPath = `/dashboard/${roleLower}`;
  console.log(`Redirecting to ${redirectPath}`);
  this.router.navigate([redirectPath]);
}




  ngOnDestroy(): void {
    // Clean up subscription to prevent memory leaks
    if (this.userSubscription) {
      this.userSubscription.unsubscribe();
    }
  }

  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/auth/login'], { queryParams: { logout: 'true' } });
    });
  }

  // Check if the current user is an admin
  isAdmin(): boolean {
    return this.currentUserRole === 'ADMIN';
  }
}
