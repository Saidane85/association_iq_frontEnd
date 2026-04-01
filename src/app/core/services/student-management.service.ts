import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class StudentManagementService {
  private apiUrl = `${environment.apiUrl}/student-management`;

  constructor(private http: HttpClient) {}

  searchStudents(query: string): Observable<{ id: number, name: string }[]> {
    const params = new HttpParams().set('query', query);
    return this.http.get<{ id: number, name: string }[]>(`${this.apiUrl}/search-students`, { params });
  }

  getLevels(): Observable<{ id: number, name: string }[]> {
    return this.http.get<{ id: number, name: string }[]>(`${this.apiUrl}/levels`);
  }

  getClassesByLevel(levelId: number): Observable<{ id: number, name: string }[]> {
    return this.http.get<{ id: number, name: string }[]>(`${this.apiUrl}/levels/${levelId}/classes`);
  }

  getStudentCurrentLevel(studentId: number, year: string): Observable<{ id: number, name: string } | null> {
    const params = new HttpParams().set('year', year);
    return this.http.get<{ id: number, name: string } | null>(`${this.apiUrl}/students/${studentId}/level`, { params });
  }

  transferStudent(candidateId: number, classId: number, isSameLevel: boolean): Observable<any> {
    const params = new HttpParams()
      .set('candidateId', candidateId.toString())
      .set('newClassId', classId.toString());
    const endpoint = isSameLevel ? 'transfer-within-level' : 'elevate-to-level';
    return this.http.post(`${this.apiUrl}/${endpoint}`, null, { params });
  }
}