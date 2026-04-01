import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, Observable, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApplyAlternativeRequest,
  BulkActionRequest,
  BulkTeacherAssignmentRequest,
  ConstraintOverrideRequest,
  RelocateSessionRequest,
  Session,
  SessionSwapRequest,
  SessionSwapResult,
  BulkActionResult
} from '../models/session.models';
import { ConflictCheckResult, ConflictDTO } from '../models/conflict.model';
import { Timetable } from '../models/timetable.model';

@Injectable({
  providedIn: 'root'
})
export class TimetableManagementService {
  private apiUrl = `${environment.apiUrl}/timetable-management`;

  constructor(private http: HttpClient) { }

  assignTeacherToSession(sessionId: number, teacherId: number): Observable<Session> {
    console.log('Assigning teacher:', { sessionId, teacherId });
    return this.http.post<Session>(
      `${this.apiUrl}/sessions/${sessionId}/assign-teacher/${teacherId}`,
      {}
    ).pipe(
      catchError(err => {
        const errorDetails = {
          status: err.status || 'unknown',
          statusText: err.statusText || 'unknown',
          error: err.error || null,
          message: err.message || 'Unknown error',
          headers: err.headers || null
        };
        console.error('Error assigning teacher, full response:', errorDetails);

        if (errorDetails.status === 400 || errorDetails.status === 409 || errorDetails.status === '400') {
          return this.checkSessionConflicts(sessionId, { type: 'TEACHER_ASSIGNMENT', teacherId }).pipe(
            tap(conflictResult => console.log('checkSessionConflicts result:', conflictResult)),
            switchMap(conflictResult => {
              let conflicts = conflictResult?.conflicts || [];
              if (!conflicts.length) {
                console.log('No conflicts returned, applying fallback TEACHER_CONFLICT');
                conflicts = [{
                  id: 0,
                  conflictType: 'TEACHER_CONFLICT',
                  message: 'Teacher already has a session at this time',
                  messageAr: 'لا يمكن تعيين المعلم - لديه حصة أخرى في نفس الوقت',
                  affectedSessionIds: [sessionId],
                  severity: 1,
                  details: null
                }];
              }
              const errorWithConflicts = new Error(errorDetails.message);
              (errorWithConflicts as any).conflicts = conflicts;
              return throwError(() => errorWithConflicts);
            }),
            catchError(conflictErr => {
              console.error('Error fetching conflicts:', conflictErr);
              const errorWithConflicts = new Error(errorDetails.message);
              (errorWithConflicts as any).conflicts = [{
                id: 0,
                conflictType: 'TEACHER_CONFLICT',
                message: 'Teacher already has a session at this time',
                messageAr: 'لا يمكن تعيين المعلم - لديه حصة أخرى في نفس الوقت',
                affectedSessionIds: [sessionId],
                severity: 1,
                details: null
              }];
              return throwError(() => errorWithConflicts);
            })
          );
        }
        const errorWithConflicts = new Error(errorDetails.message);
        (errorWithConflicts as any).conflicts = [];
        return throwError(() => errorWithConflicts);
      })
    );
  }

  removeTeacherFromSession(sessionId: number): Observable<Session> {
    console.log('Removing teacher from session:', sessionId);
    return this.http.post<Session>(
      `${this.apiUrl}/sessions/${sessionId}/remove-teacher`,
      {}
    ).pipe(
      catchError(err => {
        const errorDetails = {
          status: err.status || 'unknown',
          statusText: err.statusText || 'unknown',
          error: err.error || null,
          message: err.message || 'Failed to remove teacher',
          headers: err.headers || null
        };
        console.error('Error removing teacher, full response:', errorDetails);
        return throwError(() => {
          const errorWithConflicts = new Error(errorDetails.message);
          (errorWithConflicts as any).conflicts = [];
          return errorWithConflicts;
        });
      })
    );
  }

  relocateSession(sessionId: number, request: RelocateSessionRequest): Observable<Session> {
    return this.http.put<Session>(`${this.apiUrl}/sessions/${sessionId}/relocate`, request).pipe(
      tap(response => console.log(`Relocation response for session ${sessionId}:`, response)),
      catchError(error => {
        console.error(`Error relocating session ${sessionId}:`, error);
        const errorMessage = error.error?.message || "فشل في تغيير مكان/زمان الحصة";
        const enhancedError = new Error(errorMessage);
        (enhancedError as any).originalError = error;
        (enhancedError as any).statusCode = error.status;
        return throwError(() => enhancedError);
      })
    );
  }

  checkSessionConflicts(sessionId: number, context?: { type: 'TEACHER_ASSIGNMENT'; teacherId: number }): Observable<ConflictCheckResult> {
    console.log('Checking conflicts for session:', { sessionId, context });
    return this.http.get<ConflictCheckResult>(
      `${this.apiUrl}/sessions/${sessionId}/conflicts`
    ).pipe(
      tap(response => console.log('checkSessionConflicts response:', response)),
      catchError(err => {
        console.error('Error checking session conflicts:', {
          status: err.status || 'unknown',
          error: err.error || null,
          message: err.message || 'Unknown error'
        });
        if (context?.type === 'TEACHER_ASSIGNMENT') {
          console.log('Applying TEACHER_CONFLICT fallback for session:', sessionId);
          return of({
            hasConflicts: true,
            conflicts: [{
              id: 0,
              conflictType: 'TEACHER_CONFLICT',
              message: 'Teacher already has a session at this time',
              messageAr: 'لا يمكن تعيين المعلم - لديه حصة أخرى في نفس الوقت',
              affectedSessionIds: [sessionId],
              severity: 1,
              details: null
            }],
            resolutionOptions: []
          });
        }
        console.log('No TEACHER_ASSIGNMENT context, returning empty conflicts');
        return of({
          hasConflicts: false,
          conflicts: [],
          resolutionOptions: []
        });
      })
    );
  }

  checkMoveConflicts(sessionId: number, request: RelocateSessionRequest): Observable<ConflictCheckResult> {
    return this.http.post<ConflictCheckResult>(
      `${this.apiUrl}/sessions/${sessionId}/check-move-conflicts`,
      request
    ).pipe(
      tap(response => console.debug('Conflict Check Response:', response))
    );
  }

  getTimetableConflicts(timetableId: number): Observable<ConflictDTO[]> {
    return this.http.get<ConflictDTO[]>(`${this.apiUrl}/timetables/${timetableId}/conflicts`);
  }

  lockTimetable(timetableId: number): Observable<Timetable> {
    return this.http.post<Timetable>(`${this.apiUrl}/timetables/${timetableId}/lock`, {});
  }

  unlockTimetable(timetableId: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/timetables/${timetableId}/unlock`, {});
  }

  isTimetableLocked(timetableId: number): Observable<boolean> {
    return this.http.get<boolean>(`${this.apiUrl}/timetables/${timetableId}/is-locked`);
  }

  bulkAssignTeachers(request: BulkTeacherAssignmentRequest): Observable<BulkActionResult> {
    return this.http.post<BulkActionResult>(`${this.apiUrl}/bulk/assign-teachers`, request);
  }

  bulkRelocateSessions(request: BulkActionRequest): Observable<BulkActionResult> {
    return this.http.post<BulkActionResult>(`${this.apiUrl}/bulk/relocate-sessions`, request);
  }

  swapSessions(request: SessionSwapRequest): Observable<SessionSwapResult> {
    return this.http.post<SessionSwapResult>(`${this.apiUrl}/sessions/swap`, request);
  }

  findAlternativeSlot(sessionId: number): Observable<RelocateSessionRequest[]> {
    return this.http.get<RelocateSessionRequest[]>(
      `${this.apiUrl}/sessions/${sessionId}/alternative-slots`
    );
  }

  applyAlternativeSlot(sessionId: number, request: ApplyAlternativeRequest): Observable<void> {
    return this.http.post<void>(
      `${this.apiUrl}/sessions/${sessionId}/apply-alternative`,
      request
    ).pipe(
      catchError(err => {
        console.error('Error applying alternative slot:', err);
        if (err.status === 400 && err.error?.message?.includes('conflicts')) {
          const errorWithConflicts = new Error(err.error.message);
          (errorWithConflicts as any).conflicts = err.error.details?.conflicts || [];
          return throwError(() => errorWithConflicts);
        }
        return throwError(() => err);
      })
    );
  }

  overrideConstraints(request: ConstraintOverrideRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/constraints/override`, request);
  }

  getTimetableSessions(timetableId: number): Observable<Session[]> {
    return this.http.get<Session[]>(`${this.apiUrl}/timetables/${timetableId}/sessions`).pipe(
      catchError(err => {
        console.error('Error fetching timetable sessions:', err);
        return throwError(() => err);
      })
    );
  }

  getTeacherSessions(teacherId: number): Observable<Session[]> {
    return this.http.get<Session[]>(`${this.apiUrl}/teachers/${teacherId}/sessions`);
  }

  getStudentConflicts(studentId: number): Observable<Session[]> {
    return this.http.get<Session[]>(`${this.apiUrl}/students/${studentId}/conflicts`);
  }

  getSessionById(sessionId: number): Observable<Session> {
    return this.http.get<Session>(`${this.apiUrl}/sessions/${sessionId}`).pipe(
      catchError(err => {
        console.error('Error fetching session:', err);
        return throwError(() => err);
      })
    );
  }
}