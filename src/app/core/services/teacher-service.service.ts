import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { AcademicYearService } from './academic-year.service';
import { TimetableService } from './timetable.service';
import { environment } from 'src/environments/environment';

 export interface TeacherSession {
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
export class TeacherServiceService {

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
}
