import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StatsService {
  private apiUrl = `${environment.apiUrl}/stats`;

  constructor(private http: HttpClient) {}

  getDashboardStats(academicYear: string): Observable<{ totalClasses: number, totalStudents: number }> {
    const params = new HttpParams().set('year', academicYear);
    return this.http.get<{ totalClasses: number, totalStudents: number }>(`${this.apiUrl}/dashboard`, { params });
  }
}