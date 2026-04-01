import { Injectable } from "@angular/core"
import {  HttpClient, HttpParams,  HttpErrorResponse } from "@angular/common/http"
import {  Observable, of, BehaviorSubject } from "rxjs"
import { catchError, tap, retry, map, shareReplay } from "rxjs/operators"
import { environment } from "../../../environments/environment"
import {  Room,  Teacher,  Timetable, TimetableStatus } from "../models/timetable.model"
import  { Session } from "../models/session.models"
import  { MatSnackBar } from "@angular/material/snack-bar"

@Injectable({
  providedIn: "root",
})
export class TimetableService {
  private apiUrl = `${environment.apiUrl}/timetables`
  private roomsUrl = `${environment.apiUrl}/rooms`
  private teachersUrl = `${environment.apiUrl}/teachers`

  // ✅ FIX 9: Add caching for frequently accessed data
  private academicYearsCache$ = new BehaviorSubject<string[]>([])
  private timetablesCache$ = new BehaviorSubject<Timetable[]>([])

  constructor(
    private http: HttpClient,
    private snackBar: MatSnackBar,
  ) {}

  // ✅ FIX 10: Fixed getAllAcademicYears with proper error handling
  getAllAcademicYears(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/years`).pipe(
      tap((years) => {
        console.log("✅ Loaded academic years:", years)
        this.academicYearsCache$.next(years)
      }),
      retry(2),
      catchError((error: HttpErrorResponse) => {
        console.warn("⚠️ Failed to load years from API, using fallback", error)
        this.showError("فشل في تحميل السنوات الأكاديمية")

        // Fallback: extract years from existing timetables
        return this.getAllTimetables().pipe(
          map((timetables: Timetable[]) => {
            const years = [
              ...new Set(
                timetables
                  .map((t) => t.year)
                  .filter((year): year is string => typeof year === "string" && year.length > 0),
              ),
            ]

            const sortedYears = years.sort((a, b) => b.localeCompare(a))
            this.academicYearsCache$.next(sortedYears)
            return sortedYears
          }),
          catchError(() => {
            // Last resort: return current year
            const currentYear = new Date().getFullYear()
            const fallbackYear = `${currentYear}-${currentYear + 1}`
            this.academicYearsCache$.next([fallbackYear])
            return of([fallbackYear])
          }),
        )
      }),
      shareReplay(1),
    )
  }

  // ✅ FIX 11: Fixed getTimetablesForYear with proper typing
  getTimetablesForYear(year: string): Observable<Timetable[]> {
    if (!year || year.trim() === "") {
      return of([])
    }

    const params = new HttpParams().set("year", year)
    return this.http.get<Timetable[]>(`${this.apiUrl}/by-year`, { params }).pipe(
      tap((timetables) => console.log(`✅ Loaded ${timetables.length} timetables for year ${year}`)),
      retry(1),
      catchError((error: HttpErrorResponse) => {
        console.warn(`⚠️ Failed to load timetables for year ${year}`, error)
        this.showError(`فشل في تحميل جداول السنة ${year}`)

        // Fallback: filter from all timetables
        return this.getAllTimetables().pipe(
          map((timetables: Timetable[]) => timetables.filter((t) => t.year === year)),
          catchError(() => of([])),
        )
      }),
    )
  }

  // ✅ FIX 12: Fixed getAllTimetables with proper response handling
  getAllTimetables(): Observable<Timetable[]> {
    return this.http.get<any>(`${this.apiUrl}`).pipe(
      map((response: any) => {
        // Handle different response structures
        let timetables: Timetable[] = []

        if (response?.data && Array.isArray(response.data)) {
          timetables = response.data
        } else if (Array.isArray(response)) {
          timetables = response
        } else if (response?.success && response?.data) {
          timetables = response.data
        } else {
          console.warn("⚠️ Unexpected response structure:", response)
          timetables = []
        }

        this.timetablesCache$.next(timetables)
        return timetables
      }),
      tap((timetables) => console.log("✅ Retrieved all timetables:", timetables.length)),
      retry(2),
      catchError(this.handleError<Timetable[]>("getAllTimetables", [])),
    )
  }
  generateSessionsForTimetable(timetableId: number): Observable<Timetable> {
    return this.http.post<Timetable>(`${this.apiUrl}/${timetableId}/generate-sessions`, null).pipe(
      tap((timetable) => {
        console.log("✅ Generated sessions for timetable:", timetableId, timetable)
      }),
      catchError((error) => {
        console.error("❌ Failed to generate sessions:", error)
        throw error
      }),
    )
  }
  // ✅ FIX 13: Enhanced generateTimetableForYear
  generateTimetableForYear(year: string): Observable<Timetable> {
    if (!year || year.trim() === "") {
      return this.generateTimetable()
    }

    const params = new HttpParams().set("year", year)
    return this.http.post<Timetable>(`${this.apiUrl}/generate`, null, { params }).pipe(
      tap((timetable) => {
        console.log("✅ Generated timetable for year:", year, timetable)
        this.showSuccess(`تم إنشاء الجدول الزمني للسنة ${year} بنجاح`)
        // Refresh cache
        this.refreshTimetablesCache()
      }),
      catchError((error) => {
        console.error("❌ Failed to generate timetable for year:", year, error)
        this.showError(`فشل في إنشاء الجدول الزمني للسنة ${year}`)
        return this.handleError<Timetable>("generateTimetableForYear")(error)
      }),
    )
  }

  // ✅ FIX 14: Add cache refresh method
  private refreshTimetablesCache(): void {
    this.getAllTimetables().subscribe()
    this.getAllAcademicYears().subscribe()
  }

  // Generate new timetable (current year)
  generateTimetable(): Observable<Timetable> {
    return this.http.post<Timetable>(`${this.apiUrl}/generate`, null).pipe(
      tap((timetable) => {
        console.log("✅ Generated timetable:", timetable)
        this.showSuccess("تم إنشاء الجدول الزمني بنجاح")
        this.refreshTimetablesCache()
      }),
      catchError((error) => {
        console.log("error: ", error)
        this.showError("فشل في إنشاء الجدول الزمني")
        return this.handleError<Timetable>("generateTimetable")(error)
      }),
    )
  }

  // ✅ FIX 15: Enhanced getLatestTimetableId with better fallback
  getLatestTimetableId(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/latest-id`).pipe(
      tap((id) => console.log("✅ Latest timetable ID:", id)),
      retry(1),
      catchError(() => {
        console.warn("⚠️ Failed to get latest ID, using fallback")
        return this.getAllTimetables().pipe(
          map((timetables: Timetable[]) => {
            if (timetables.length === 0) {
              console.warn("⚠️ No timetables available")
              return 0
            }
            const latestId = Math.max(...timetables.map((t) => t.id))
            console.log("✅ Fallback latest ID:", latestId)
            return latestId
          }),
          catchError(() => of(0)),
        )
      }),
    )
  }

  // Status management methods
  updateTimetableStatus(id: number, status: TimetableStatus): Observable<Timetable> {
    const params = new HttpParams().set("status", status)
    return this.http.patch<Timetable>(`${this.apiUrl}/${id}/status`, null, { params }).pipe(
      tap(() => {
        this.showSuccess("تم تحديث حالة الجدول الزمني")
        this.refreshTimetablesCache()
      }),
      catchError((error) => {
        this.showError("فشل في تحديث حالة الجدول الزمني")
        return this.handleError<Timetable>("updateTimetableStatus")(error)
      }),
    )
  }



  getStatusDisplayName(status: TimetableStatus): string {
    const statusNames = {
      [TimetableStatus.DRAFT]: "مسودة",
      [TimetableStatus.PUBLISHED]: "منشور",
       [TimetableStatus.ARCHIVED]: "أرشيف",
    }
    return statusNames[status] || status
  }

  getStatusColor(status: TimetableStatus): string {
    const statusColors = {
      [TimetableStatus.DRAFT]: "accent",
      [TimetableStatus.PUBLISHED]: "primary",
      [TimetableStatus.ARCHIVED]: "primary",
    }
    return statusColors[status] || "accent"
  }

  // Get all rooms
  getRooms(): Observable<Room[]> {
    return this.http.get<Room[]>(this.roomsUrl).pipe(
      map((rooms) =>
        rooms.map((room) => ({
          id: +room.id,
          libelle: room.libelle || room.name || "",
          capacite: room.capacite || 0,
          name: room.name || room.libelle || "",
        })),
      ),
      tap((rooms) => console.log("✅ Fetched rooms:", rooms.length)),
      catchError(this.handleError<Room[]>("getRooms", [])),
    )
  }

  // Get all teachers
  getTeachers(): Observable<Teacher[]> {
    return this.http.get<Teacher[]>(this.teachersUrl).pipe(
      tap((teachers) => console.log("✅ Fetched teachers:", teachers.length)),
      catchError(this.handleError<Teacher[]>("getTeachers", [])),
    )
  }

  // Get timetable by ID
  getTimetable(id: number): Observable<Timetable> {
    return this.http.get<Timetable>(`${this.apiUrl}/${id}`).pipe(
      tap((timetable) => console.log("✅ Retrieved timetable:", timetable)),
      retry(1),
      catchError(this.handleError<Timetable>("getTimetable")),
    )
  }

  // Get timetable sessions
  getTimetableSessions(timetableId: number): Observable<Session[]> {
    return this.http.get<Session[]>(`${this.apiUrl}/${timetableId}/sessions`).pipe(
      tap((sessions) => console.log(`✅ Retrieved ${sessions.length} sessions for timetable ${timetableId}`)),
      catchError(this.handleError<Session[]>("getTimetableSessions", [])),
    )
  }

  // Filter sessions
  filterSessions(timetableId: number, category?: string, day?: string, teacherId?: number): Observable<Session[]> {
    let params = new HttpParams()
    if (category) params = params.set("category", category)
    if (day) params = params.set("day", day)
    if (teacherId) params = params.set("teacherId", teacherId.toString())

    return this.http
      .get<Session[]>(`${this.apiUrl}/${timetableId}/sessions/filter`, { params })
      .pipe(catchError(this.handleError<Session[]>("filterSessions", [])))
  }

  // Get categories
  getCategories(): Observable<string[]> {
    return this.http
      .get<string[]>(`${this.apiUrl}/categories`)
      .pipe(catchError(this.handleError<string[]>("getCategories", [])))
  }

  // Get student sessions
  getStudentSessions(studentId: number): Observable<Session[]> {
    return this.http
      .get<Session[]>(`${this.apiUrl}/debug/student-sessions/${studentId}`)
      .pipe(catchError(this.handleError<Session[]>("getStudentSessions", [])))
  }

  // Get available days
  getAvailableDays(timetableId: number): Observable<string[]> {
    return this.http
      .get<string[]>(`${this.apiUrl}/${timetableId}/days`)
      .pipe(catchError(this.handleError<string[]>("getAvailableDays", [])))
  }

  // Get room utilization
  getRoomUtilization(timetableId: number): Observable<Room[]> {
    return this.http
      .get<Room[]>(`${this.apiUrl}/${timetableId}/rooms`)
      .pipe(catchError(this.handleError<Room[]>("getRoomUtilization", [])))
  }

  // Get teacher workload
  getTeacherWorkload(timetableId: number): Observable<Teacher[]> {
    return this.http
      .get<Teacher[]>(`${this.apiUrl}/${timetableId}/teacher-workload`)
      .pipe(catchError(this.handleError<Teacher[]>("getTeacherWorkload", [])))
  }

  // ✅ FIX 16: Enhanced error handler with user feedback
  private handleError<T>(operation = "operation", result?: T) {
    return (error: HttpErrorResponse): Observable<T> => {
      console.error(`❌ ${operation} failed:`, error)

      // Don't show error message for some operations to avoid spam
      const silentOperations = ["getAllTimetables", "getAllAcademicYears"]
      if (!silentOperations.includes(operation)) {
        this.showError(`خطأ في ${operation}`)
      }

      return of(result as T)
    }
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, "إغلاق", {
      duration: 3000,
      panelClass: ["success-snackbar"],
    })
  }

  private showError(message: string): void {
    this.snackBar.open(message, "إغلاق", {
      duration: 5000,
      panelClass: ["error-snackbar"],
    })
  }

  // ✅ FIX 17: Add cache getters for components
  getAcademicYearsCache(): Observable<string[]> {
    return this.academicYearsCache$.asObservable()
  }

  getTimetablesCache(): Observable<Timetable[]> {
    return this.timetablesCache$.asObservable()
  }

  publishTimetable(timetableId: number): Observable<Timetable> {
    return this.http.post<Timetable>(`${this.apiUrl}/${timetableId}/publish`, {});
  }

  getUnscheduledClassesWithReason(timetableId: number): Observable<Map<string, string>> {
    return this.http.get<Map<string, string>>(`${this.apiUrl}/${timetableId}/unscheduled-classes`).pipe(
      catchError(this.handleError<Map<string, string>>('getUnscheduledClassesWithReason', new Map()))
    );
  }

  regenerateForUnscheduledClasses(timetableId: number): Observable<Timetable> {
    return this.http.post<Timetable>(`${this.apiUrl}/${timetableId}/regenerate-unscheduled`, null).pipe(
      catchError(this.handleError<Timetable>('regenerateForUnscheduledClasses'))
    );
  }

  getTimetablesByYear(year: string): Observable<Timetable[]> {
  if (!year || year.trim() === '') {
    return of([]);
  }

  const params = new HttpParams().set('year', year);
  
  return this.http.get<Timetable[]>(`${this.apiUrl}/by-year`, { params }).pipe(
    tap(timetables => {
      console.log(`✅ Fetched ${timetables.length} timetables for year ${year}`);
      // Update cache
      const currentCache = this.timetablesCache$.value;
      const updatedCache = [...currentCache, ...timetables.filter(t => 
        !currentCache.some(cached => cached.id === t.id)
      )];
      this.timetablesCache$.next(updatedCache);
    }),
    catchError(this.handleError<Timetable[]>('getTimetablesByYear', []))
  );
}

// Get full timetable with sessions
getFullTimetable(timetableId: number): Observable<Session[]> {
  if (!timetableId || timetableId <= 0) {
    return of([]);
  }

  return this.http.get<Session[]>(`${this.apiUrl}/timetable/${timetableId}`).pipe(
    tap(sessions => console.log(`✅ Fetched ${sessions.length} sessions for timetable ${timetableId}`)),
    catchError(this.handleError<Session[]>('getFullTimetable', []))
  );
}
}
