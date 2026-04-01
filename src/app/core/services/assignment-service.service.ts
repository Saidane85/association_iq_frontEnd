import { Injectable } from "@angular/core"
import { HttpClient } from "@angular/common/http"
import type { Observable } from "rxjs"
import { environment } from "src/environments/environment"

@Injectable({
  providedIn: "root",
})
export class AssignmentService {
  private apiUrl = `${environment.apiUrl}/class-assignment`

  constructor(private http: HttpClient) {}

  getAssignmentState(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/assignment-state`)
  }

  completeAutoAssignment(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/complete-auto-assignment`, {})
  }

  assignPendingCandidates(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/assign-pending-candidates`, {})
  }

  assignContinuingStudents(): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/assign-continuing-students`, {})
  }

  getAssignmentSummary(academicYear: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/assignment-summary/${academicYear}`)
  }

  getPendingCandidates(academicYear: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/pending-candidates/${academicYear}`)
  }

  getContinuingStudents(previousYear: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/continuing-students/${previousYear}`)
  }

  getClassAssignments(classId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/class-assignments/${classId}`)
  }

  getStudentAssignmentByCategory(studentId: number, categoryId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/student-assignment/${studentId}/category/${categoryId}`)
  }

  verifyAssignments(academicYear: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/verify-assignments/${academicYear}`, {})
  }

  getAssignmentStatistics(academicYear: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/statistics/${academicYear}`)
  }

  getClassCapacityInfo(classId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/class-capacity/${classId}`)
  }

  
}
