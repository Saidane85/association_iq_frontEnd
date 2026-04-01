import { Injectable } from "@angular/core"
import {  HttpClient, HttpParams } from "@angular/common/http"
import  { Observable } from "rxjs"
import { map } from "rxjs/operators"
import { environment } from "../../../environments/environment"

export interface RegistrationConfig {
  registrationActive: boolean
  registrationStartDate: string
  registrationEndDate: string
  currentAcademicYear: string
  withinRegistrationPeriod: boolean
}

export interface AcademicYearResponse {
  academicYear: string
  previousAcademicYear?: string
  allYears?: string[]
}

export interface AssignmentState {
  totalAssignments: number
  pendingAssignments: number
  lastAssignmentRun?: string
  academicYear: string
}

@Injectable({ providedIn: "root" })
export class AcademicYearService {
  private apiUrl = `${environment.apiUrl}/academic-year`

  constructor(private http: HttpClient) {}

  // ========================
  // ACADEMIC YEAR MANAGEMENT
  // ========================

  getCurrentAcademicYear(): Observable<string> {
    // ✅ FIXED: Expect JSON response, not text
    return this.http.get<AcademicYearResponse>(`${this.apiUrl}/current`).pipe(
      map((response) => {
        console.log("🔍 Raw response from /current:", response)

        // Extract the academicYear from the response object
        if (response && response.academicYear) {
          return response.academicYear
        }

        // Fallback if structure is different
        if (typeof response === "string") {
          return response
        }

        console.error("❌ Unexpected response format:", response)
        throw new Error("Invalid response format from getCurrentAcademicYear")
      }),
    )
  }

  getPreviousAcademicYear(): Observable<string> {
    // ✅ FIXED: Use the /current endpoint and extract previousAcademicYear
    return this.http.get<AcademicYearResponse>(`${this.apiUrl}/current`).pipe(
      map((response) => {
        console.log("🔍 Raw response from /current for previous year:", response)

        if (response && response.previousAcademicYear) {
          return response.previousAcademicYear
        }

        // Fallback: calculate previous year from current
        if (response && response.academicYear) {
          const currentYear = response.academicYear
          const [startYear] = currentYear.split("-").map(Number)
          return `${startYear - 1}-${startYear}`
        }

        console.error("❌ Cannot determine previous academic year from:", response)
        throw new Error("Cannot determine previous academic year")
      }),
    )
  }

  getAllAcademicYears(): Observable<string[]> {
    return this.http.get<AcademicYearResponse>(`${this.apiUrl}/all`).pipe(
      map((response) => {
        console.log("🔍 Raw response from /all:", response)
        return response.allYears || []
      }),
    )
  }

  startNewAcademicYear(year: string): Observable<{ message: string; year: string }> {
    const params = new HttpParams().set("year", year)
    return this.http.post<{ message: string; year: string }>(`${this.apiUrl}/start-new`, null, { params })
  }

  setCurrentAcademicYear(year: string): Observable<{ message: string; year: string }> {
    const params = new HttpParams().set("year", year)
    return this.http.post<{ message: string; year: string }>(`${this.apiUrl}/set-current`, null, { params })
  }

  initializeParameters(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/initialize-parameters`, {})
  }

  // ========================
  // REGISTRATION MANAGEMENT
  // ========================

  getRegistrationConfig(): Observable<RegistrationConfig> {
    return this.http.get<RegistrationConfig>(`${this.apiUrl}/registration-config`)
  }

  configureRegistrationPeriod(startDate: string, endDate: string, isActive: boolean): Observable<any> {
    const payload = {
      startDate: startDate,
      endDate: endDate,
      isActive: isActive,
    }
    return this.http.post<any>(`${this.apiUrl}/configure-registration`, payload)
  }

  updateRegistrationPeriod(dates: { startDate: string; endDate: string }): Observable<RegistrationConfig> {
    const payload = {
      startDate: dates.startDate,
      endDate: dates.endDate,
      active: true,
    }
    return this.http.post<RegistrationConfig>(`${this.apiUrl}/configure-registration`, payload)
  }

  openRegistration(endDate: string): Observable<RegistrationConfig> {
    const payload = { endDate: endDate }
    return this.http.post<RegistrationConfig>(`${this.apiUrl}/open-registration`, payload)
  }

  closeRegistration(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/close-registration`, {})
  }

  closeRegistrationSimple(): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.apiUrl}/close-registration-simple`, {})
  }

  reopenRegistrationSimple(endDate: string): Observable<{ message: string }> {
    const params = new HttpParams().set("newEndDate", endDate)
    return this.http.post<{ message: string }>(`${this.apiUrl}/reopen-registration-simple`, null, { params })
  }

  // ========================
  // ASSIGNMENT INFO
  // ========================

  getAssignmentSummary(): Observable<{ totalAssignments: number; pendingAssignments: number }> {
    return this.http.get<{ totalAssignments: number; pendingAssignments: number }>(`${this.apiUrl}/assignment-summary`)
  }
}
