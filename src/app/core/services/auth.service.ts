import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, UserProfile } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;
  private currentUserSubject: BehaviorSubject<UserProfile | null>;
  public currentUser$: Observable<UserProfile | null>;

  constructor(
    private http: HttpClient,
    private router: Router,
  ) {
    // Initialize with safe user loading
    let user = null;
    try {
      const userJson = localStorage.getItem("currentUser");
      if (userJson && userJson !== 'undefined' && userJson !== 'null') {
        user = JSON.parse(userJson);
        // Validate that the parsed user has the expected structure
        if (!user || !user.username || !user.role) {
          console.warn("Stored user data is invalid, clearing storage");
          localStorage.removeItem("currentUser");
          localStorage.removeItem("token");
          localStorage.removeItem("refreshToken");
          user = null;
        }
      }
    } catch (error) {
      console.error("Error loading user from storage:", error);
      localStorage.removeItem("currentUser");
      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
    }

    this.currentUserSubject = new BehaviorSubject<UserProfile | null>(user);
    this.currentUser$ = this.currentUserSubject.asObservable();
  }

  // Getters
  public get currentUserValue(): UserProfile | null {
    return this.currentUserSubject.value;
  }

  public get isLoggedIn(): boolean {
    return !!this.getToken();
  }

  public getCurrentUser(): Observable<UserProfile | null> {
    return this.currentUser$;
  }

  // Token Management
  public getToken(): string | null {
    return localStorage.getItem("token");
  }

  public getRefreshToken(): string | null {
    return localStorage.getItem("refreshToken");
  }

  // Role Management
  public getUserRole(): string | null {
    const user = this.currentUserValue;
    return user ? user.role : null;
  }

  public hasRole(role: string | string[]): boolean {
    const userRole = this.getUserRole();
    if (!userRole) return false;

    if (Array.isArray(role)) {
      return role.includes(userRole);
    }

    return userRole === role;
  }

  // Authentication Methods
 
login(credentials: LoginRequest): Observable<LoginResponse> {
  return this.http.post<LoginResponse>(`${this.apiUrl}/login`, credentials)
    .pipe(
      tap(response => {
        // Store user details and jwt token in local storage to keep user logged in details and jwt token in local storage to keep user logged in
        if (response && response.token) {
          // Extract user info from response
          const user: UserProfile = {
            id: response.user?.id || 0,
            username: response.user?.username || response.username || credentials.username,
            email: response.user?.email || response.email || '',
            role: response.user?.role || response.role || '',
            verified: response.user?.verified || true,
            passwordResetRequired: response.user?.passwordResetRequired || false,
            status: null,
            dateNaissance: null,
            telephone: null,
            adult: false
          };
          
          // Log the user role for debugging
          console.log('User logged in with role:', user.role);
          
          // Store auth data
          localStorage.setItem('token', response.token);
          localStorage.setItem('refreshToken', response.refreshToken);
          localStorage.setItem('currentUser', JSON.stringify(user));
          
          // Update the behavior subject
          this.currentUserSubject.next(user);
        }
      }),
      catchError(error => {
        console.log('Login error:', error);
        return throwError(() => error);
      })
    );

    
}
  logout(): Observable<void> {
    // Call the logout endpoint if available
    return this.http.post<void>(`${this.apiUrl}/logout`, {
      refreshToken: this.getRefreshToken()
    }).pipe(
      tap(() => this.clearUserData()),
      catchError(error => {
        console.error("Logout error:", error);
        // Still clear user data even if logout API fails
        this.clearUserData();
        return of(void 0);
      })
    );
  }

  private clearUserData(): void {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("currentUser");
    this.currentUserSubject.next(null);
    this.router.navigate(["/auth/login"]);
  }

  refreshToken(refreshToken: string): Observable<{ token: string }> {
    return this.http.post<{ token: string }>(`${this.apiUrl}/refresh-token`, { refreshToken }).pipe(
      tap(response => {
        if (response && response.token) {
          localStorage.setItem("token", response.token);
        }
      })
    );
  }

  // Password Management
  getPasswordResetToken(username: string): Observable<{ resetToken: string }> {
    return this.http.post<{ resetToken: string }>(`${this.apiUrl}/get-reset-token`, { username });
  }

  forgotPassword(email: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/forgot-password?email=${email}`, {});
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/reset-password?token=${token}`, 
      { token, newPassword }
    );
  }

  changePassword(oldPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/change-password`, { oldPassword, newPassword });
  }

  firstLogin(username: string, code: string, newPassword: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/first-login`, { 
      username, 
      code, 
      newPassword 
    }).pipe(
      tap((response) => {
        if (response && response.token) {
          localStorage.setItem("token", response.token);
          if (response.refreshToken) {
            localStorage.setItem("refreshToken", response.refreshToken);
          }
          
          // Create a user profile object similar to the login method
          const userProfile: UserProfile = {
            id: response.id || 0,
            username: response.username || '',
            email: response.email || '',
            role: response.role || '',
            verified: true,
            customId: response.customId || '',
            status: null,
            dateNaissance: null,
            telephone: null,
            adult: false
          };
          
          // Extract data from response.user if available
          if (response.user) {
            if (!userProfile.id && response.user.id) userProfile.id = response.user.id;
            if (!userProfile.username && response.user.username) userProfile.username = response.user.username;
            if (!userProfile.email && response.user.email) userProfile.email = response.user.email;
            if (!userProfile.role && response.user.role) userProfile.role = response.user.role;
            if (response.user.verified !== undefined) userProfile.verified = response.user.verified;
          }
          
          // Extract name from fullName if available
          if (response.fullName) {
            const nameParts = response.fullName.split(' ');
            if (nameParts.length > 1) {
              userProfile.prenom = nameParts[0];
              userProfile.nom = nameParts.slice(1).join(' ');
            } else {
              userProfile.prenom = response.fullName;
            }
          }
          
          // Store the user data
          localStorage.setItem("currentUser", JSON.stringify(userProfile));
          this.currentUserSubject.next(userProfile);
        }
      })
    );
  }

  confirmEmail(token: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/confirm-email`, { token });
  }

  // Profile Management
  getUserProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${environment.apiUrl}/profile`).pipe(
      tap((user) => {
        // Save the updated profile to local storage and update the behavior subject
        localStorage.setItem("currentUser", JSON.stringify(user));
        this.currentUserSubject.next(user);
      }),
      catchError(error => {
        console.error('Error fetching user profile:', error);
        return throwError(() => error);
      })
    );
  }

  updateUserProfile(data: Partial<UserProfile>): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/profile`, data).pipe(
      tap((user) => {
        localStorage.setItem("currentUser", JSON.stringify(user));
        this.currentUserSubject.next(user);
      })
    );
  }

  // Get current user ID with profile information
  getCurrentUserId(): Observable<number> {
    return this.getUserProfile().pipe(
      map(user => {
        if (!user || !user.id || user.id === 0) {
          console.error('Invalid user ID in profile:', user);
          throw new Error('Unable to retrieve user ID');
        }
        console.log('Retrieved user ID:', user.id);
        return user.id;
      })
    );
  }
} 