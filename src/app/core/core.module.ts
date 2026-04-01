import { NgModule, Optional, SkipSelf } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { JwtModule, JwtHelperService } from '@auth0/angular-jwt';

// Services
import { authService } from './services/authentication.service';
import { AdminService } from './services/admin.service';
import { CategoryService } from './services/category.service';
import { LevelService } from './services/level.service';
import { TimetableManagementService } from './services/timetable-management.service';
import { TimetableService } from './services/timetable.service';

// Interceptors

// Guards
import { AuthGuard } from './guards/auth.guard';
import { AdminGuard } from './guards/admin.guard';
import { ParentServiceDirective } from './services/parent-service.directive';

@NgModule({
  imports: [
    CommonModule,
    JwtModule.forRoot({
      config: {
        tokenGetter: () => localStorage.getItem('token'),
        allowedDomains: ['localhost', 'your-production-domain.com'], // Add your production domain
        disallowedRoutes: [
          '/auth/login',
          '/auth/register',
          '/auth/refresh-token',
          '/auth/forgot-password',
          '/auth/reset-password'
        ],
        skipWhenExpired: true
      }
    })
  ],
  providers: [
    // Guards
    AuthGuard,
    AdminGuard,

    // Services
    { provide: 'AuthService', useValue: authService },
    AdminService,
    CategoryService,
    LevelService,
    TimetableManagementService,
    TimetableService,

    // JWT Helper Service
    JwtHelperService,

    // Interceptors
    
  ],
  declarations: [
    ParentServiceDirective
  ]
})
export class CoreModule {
  constructor(@Optional() @SkipSelf() parentModule: CoreModule) {
    if (parentModule) {
      throw new Error('CoreModule is already loaded. Import it in AppModule only.');
    }
  }
}