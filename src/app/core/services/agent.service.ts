import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { TimetableService } from './timetable.service';
import { AcademicYearService } from './academic-year.service';
import { catchError, map, Observable, of, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AgentService {
  getExamTypes() {
    throw new Error('Method not implemented.');
  }
  getClasses() {
    throw new Error('Method not implemented.');
  }
  private apiUrl = `${environment.apiUrl}`;

  constructor(
    private http: HttpClient,
    private timetableService: TimetableService,
    private academicYearService: AcademicYearService
  ) {}

  getAgentData(): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('token')}`
    });

    return this.http.get(`${this.apiUrl}/profile`, { headers }).pipe(
      map((user: any) => ({
        user: {
          prenom: user.prenom,
          nom: user.nom,
          email: user.email,
          telephone: user.telephone,
          dateNaissance: user.dateNaissance,
          status: user.status === 'ACTIVE' ? 'نشط' : 'غير نشط'
        }
      })),
      catchError((err) => {
        console.error('Error fetching user data:', err);
        return of({ user: {} });
      })
    );
  }

logout(): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('token')}`
    });

    return this.http.post(`${this.apiUrl}/auth/logout`, {}, { headers }).pipe(
      tap(() => {
        // Clear token and any other user data
        localStorage.removeItem('token');
        // Optionally clear other stored data
        localStorage.removeItem('currentUser'); // Adjust if you store user data
      }),
      catchError((err) => {
        console.error('Logout request failed:', err);
        // Clear token even on error to ensure client-side logout
        localStorage.removeItem('token');
        localStorage.removeItem('currentUser');
        return of({ success: false, message: 'Logout failed, but cleared local session' });
      })
    );
  }

  getAgentProfile(): Observable<any> {
    return this.http.get(`${this.apiUrl}/profile`).pipe(
      map((response: any) => {
        return {
          prenom: response.prenom,
          nom: response.nom,
          email: response.email,
          telephone: response.telephone,
          dateNaissance: response.dateNaissance,
          adresse: response.adresse,
          status: response.status === 'ACTIVE' ? 'نشط' : 'غير نشط'
        };
      }),
      catchError(error => {
        console.error('Error fetching profile:', error);
        throw error;
      })
    );
  }

  updateAgentProfile(profileData: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile`, profileData).pipe(
      map((response: any) => {
        return {
          prenom: response.prenom,
          nom: response.nom,
          email: response.email,
          telephone: response.telephone,
          dateNaissance: response.dateNaissance,
          adresse: response.adresse,
          status: response.status === 'ACTIVE' ? 'نشط' : 'غير نشط'
        };
      }),
      catchError(error => {
        console.error('Error updating profile:', error);
        throw error;
      })
    );
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/profile/change-password`, {
      currentPassword,
      newPassword
    }).pipe(
      catchError(error => {
        console.error('Error changing password:', error);
        throw error;
      })
    );
  }

}