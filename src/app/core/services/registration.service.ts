import { Injectable } from "@angular/core"
import { HttpClient } from "@angular/common/http"
import type { Observable } from "rxjs"
import { environment } from "../../../environments/environment"
import type { RegistrationRequest, RegistrationResponseDTO, } from "../models/registration.models"
import { ChildRegistrationRequest } from "../models/auth.models"

@Injectable({
  providedIn: "root",
})
export class RegistrationService {
  private apiUrl = `${environment.apiUrl}/registration`

  constructor(private http: HttpClient) {}

  registerCandidate(data: RegistrationRequest): Observable<RegistrationResponseDTO> {
    return this.http.post<RegistrationResponseDTO>(`${this.apiUrl}/candidate`, data)
  }

  registerParent(data: RegistrationRequest): Observable<RegistrationResponseDTO> {
    return this.http.post<RegistrationResponseDTO>(`${this.apiUrl}/parent`, data)
  }

  registerChild(parentId: number, data: ChildRegistrationRequest): Observable<RegistrationResponseDTO> {
    return this.http.post<RegistrationResponseDTO>(`${this.apiUrl}/parent/${parentId}/child`, data)
  }

  verifyEmail(token: string): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/auth/verify-email?token=${token}`)
  }

  resendVerificationEmail(email: string): Observable<any> {
    return this.http.post<any>(`${environment.apiUrl}/auth/resend-verification`, { email })
  }
}
