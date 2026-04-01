import { Injectable } from "@angular/core"
import  { HttpClient } from "@angular/common/http"
import  { Observable } from "rxjs"
import { environment } from "../../../environments/environment"
import type { RegistrationConfig } from "./academic-year.service" // ✅ FIXED: Import without 'type'

@Injectable({ providedIn: "root" })
export class SystemParameterService {
  private apiUrl = `${environment.apiUrl}/academic-year`

  constructor(private http: HttpClient) {} // ✅ FIXED: HttpClient can now be injected

  getRegistrationConfig(): Observable<RegistrationConfig> {
    return this.http.get<RegistrationConfig>(`${this.apiUrl}/registration-config`)
  }

  updateRegistrationPeriod(dates: { startDate: Date; endDate: Date }): Observable<RegistrationConfig> {
    const payload = {
      startDate: this.formatDate(dates.startDate),
      endDate: this.formatDate(dates.endDate),
      active: true,
    }
    return this.http.post<RegistrationConfig>(`${this.apiUrl}/configure-registration`, payload)
  }

  openRegistration(dates: { startDate?: Date; endDate: Date }): Observable<RegistrationConfig> {
    const payload = {
      startDate: dates.startDate ? this.formatDate(dates.startDate) : this.formatDate(new Date()),
      endDate: this.formatDate(dates.endDate),
    }
    return this.http.post<RegistrationConfig>(`${this.apiUrl}/open-registration`, payload)
  }

  closeRegistration(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/close-registration`, null)
  }

  private formatDate(date: Date): string {
    return date.toISOString().split("T")[0] // YYYY-MM-DD format
  }
}

// ✅ FIXED: Export RegistrationConfig for other components
export { RegistrationConfig } from "./academic-year.service"
