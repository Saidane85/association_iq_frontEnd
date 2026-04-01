import { Injectable } from "@angular/core"
import {  HttpClient, HttpHeaders } from "@angular/common/http"
import {  Observable, of } from "rxjs"
import { map, switchMap, catchError } from "rxjs/operators"
import { environment } from "../../../environments/environment"
import  { TimetableService } from "./timetable.service"
import  { AcademicYearService } from "./academic-year.service"
import  { UserDTO } from "../models/user.models" // FIXED: Corrected import path

export interface ChildResultDTO {
  scale: number
  id: number
  studentId: number
  studentName: string
  type: "EXAM_RESULT" | "JURY_DECISION" | "GRADUATION"
  academicYear: string
  classId?: number
  className?: string
  examTypeId?: number
  examTypeName?: string
  score?: number
  status?: string
  recordedBy?: string
  verifiedBy?: string
  recordedAt?: string
  verifiedAt?: string
  categoryId?: number
  categoryName?: string
  decision?: string
  coefficient?: number
  comments?: string
  graduationDate?: string
}

export interface SessionDTO {
  id: number
  day: string
  timeSlotStartTime: string
  timeSlotEndTime: string
  className: string
  teacherName: string
  teacherNameAr?: string
  roomName: string
  levelName?: string
}

@Injectable({
  providedIn: "root",
})
export class StudentService {
  private apiUrl = `${environment.apiUrl}`

  constructor(
    private http: HttpClient,
    private timetableService: TimetableService,
    private academicYearService: AcademicYearService,
  ) {}

  // Standardized method using UserDTO
  getStudentData(): Observable<{ user: UserDTO }> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    })

    return this.http.get<UserDTO>(`${this.apiUrl}/profile`, { headers }).pipe(
      map((userDTO: UserDTO) => ({
        user: userDTO,
      })),
      catchError((err) => {
        console.error("Error fetching user data:", err)
        return of({ user: {} as UserDTO })
      }),
    )
  }

  getSchedule(): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    })

    return this.academicYearService.getCurrentAcademicYear().pipe(
      switchMap((academicYear: string) => {
        return this.timetableService.getTimetablesForYear(academicYear).pipe(
          switchMap((timetables: any[]) => {
            const publishedTimetable = timetables.find((t) => t.status === "PUBLISHED")
            if (!publishedTimetable) {
              return of({ schedule: [], levels: [], message: "لا يوجد جدول زمني منشور لهذا العام" })
            }

            return this.http
              .get<SessionDTO[]>(`${this.apiUrl}/candidates/schedule/${publishedTimetable.id}`, { headers })
              .pipe(
                map((sessions: SessionDTO[]) => ({
                  schedule: sessions.map((session) => ({
                    id: session.id,
                    day: session.day || "غير محدد",
                    time: `${session.timeSlotStartTime} - ${session.timeSlotEndTime}`,
                    subject: session.className || "غير محدد",
                    teacher: session.teacherNameAr || session.teacherName || "غير محدد",
                    room: session.roomName || "غير محدد",
                    level: session.levelName || "غير محدد",
                  })),
                  levels: [...new Set(sessions.map((session) => session.levelName).filter((level) => level))],
                  message: null,
                })),
              )
          }),
          catchError(() => of({ schedule: [], levels: [], message: "لا يوجد جدول زمني منشور لهذا العام" })),
        )
      }),
      catchError((err) => {
        console.error("Error fetching academic year or schedule:", err)
        return of({ schedule: [], levels: [], message: "لا يمكن تحميل الجدول الزمني بسبب خطأ في النظام" })
      }),
    )
  }

  getResults(academicYear?: string): Observable<ChildResultDTO[]> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    })

    const endpoint = `${this.apiUrl}/candidates/results${academicYear ? `?academicYear=${academicYear}` : ""}`

    return this.http.get<ChildResultDTO[]>(endpoint, { headers }).pipe(
      map((results) => results.filter((result) => result.type !== "EXAM_RESULT" || result.status === "APPROVED")),
      catchError((err) => {
        console.error("Error fetching results:", err)
        return of([])
      }),
    )
  }

  // FIXED: Better profile update with proper data formatting
  updateProfile(profileData: any): Observable<UserDTO> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
    })

    // Format the data properly for backend
    const formattedData = {
      ...profileData,
      // Convert date to proper format if it exists
      dateNaissance: profileData.dateNaissance ? this.formatDateForBackend(profileData.dateNaissance) : null,
    }

    console.log("Sending profile data:", formattedData) // Debug log

    return this.http.put<UserDTO>(`${this.apiUrl}/profile`, formattedData, { headers })
  }

  // FIXED: Helper method to format date properly
  private formatDateForBackend(dateValue: string): string {
    if (!dateValue) return ""

    try {
      // If it's already in yyyy-MM-dd format, return as is
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        return dateValue
      }

      // If it's an ISO string, extract just the date part
      if (dateValue.includes("T")) {
        return dateValue.split("T")[0]
      }

      // Try to parse and format
      const date = new Date(dateValue)
      if (!isNaN(date.getTime())) {
        return date.toISOString().split("T")[0]
      }

      return dateValue
    } catch (error) {
      console.error("Error formatting date:", error)
      return dateValue
    }
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
      "Content-Type": "application/json",
    })

    const body = {
      currentPassword,
      newPassword,
    }

    return this.http.put(`${this.apiUrl}/profile/change-password`, body, { headers })
  }

  logout(): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    })

    return this.http.post(`${this.apiUrl}/auth/logout`, {}, { headers }).pipe(
      catchError((err) => {
        console.error("Logout error:", err)
        return of({ success: false })
      }),
    )
  }
}
