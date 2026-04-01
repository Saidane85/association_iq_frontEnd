import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, switchMap, tap } from 'rxjs/operators';
import { AcademicYearService } from './academic-year.service';
import { TimetableService } from './timetable.service';
import { environment } from 'src/environments/environment';

 export interface TeacherSession {
  timeSlotStartTime: any;
  timeSlotEndTime: any;
  levelName: any;
  roomName: any;
  classStudentCount: any;
  roomType: any;
  mosqueName: any;
  categoryName: any;
  id: number;
  day: string;
  startTime: string;
  endTime: string;
  subject: string;
  className: string;
  room: string;
}

export interface TeacherCandidate {
  id: number;
  firstName: string;
  lastName: string;
  className: string;
  levelName: string;
  categoryName: string;
  classId: number;
}

export interface TeacherNote {
  id: number;
  studentId: number;
  classId: number;
  academicYear: string;
  note: string;
  writtenBy: string;
  writtenAt: string;
}
@Injectable({
  providedIn: 'root'
})
export class TeacherService {

  private apiUrl = `${environment.apiUrl}/teachers`;

  constructor(
    private http: HttpClient,
    private academicYearService: AcademicYearService,
    private timetableService: TimetableService
  ) {}

  getTeacherSchedule(): Observable<TeacherSession[]> {
    return this.academicYearService.getCurrentAcademicYear().pipe(
      switchMap(year => {
        return this.timetableService.getTimetablesForYear(year).pipe(
          switchMap(timetables => {
            const publishedTimetable = timetables.find(t => t.status === 'PUBLISHED');
            if (!publishedTimetable) {
              throw new Error('No published timetable found');
            }
            return this.http.get<TeacherSession[]>(
              `${this.apiUrl}/schedule/${publishedTimetable.id}`
            );
          })
        );
      })
    );
  }

  getClassCandidates(): Observable<TeacherCandidate[]> {
    return this.http.get<TeacherCandidate[]>(`${this.apiUrl}/candidates`);
  }

  addCandidateNote(studentId: number, classId: number, note: string, academicYear: string): Observable<TeacherNote> {
    return this.http.post<TeacherNote>(`${this.apiUrl}/notes`, null, {
      params: {
        studentId: studentId.toString(),
        classId: classId.toString(),
        note,
        academicYear
      }
    });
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
}
