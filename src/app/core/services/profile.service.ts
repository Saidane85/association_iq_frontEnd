// profile.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { PasswordChangeRequest, ProfileUpdateRequest, UserDTO } from '../models/Profile.model';

@Injectable({
  providedIn: 'root'
})
export class ProfileService {
  private apiUrl = `${environment.apiUrl}/profile`;

  constructor(private http: HttpClient) {}

  getUserProfile(): Observable<UserDTO> {
    return this.http.get<UserDTO>(this.apiUrl);
  }

  updateProfile(profileData: ProfileUpdateRequest): Observable<UserDTO> {
    // Format date for backend
    const formattedData = {
      ...profileData,
      dateNaissance: profileData.dateNaissance 
        ? this.formatDateForBackend(profileData.dateNaissance) 
        : null
    };

    return this.http.put<UserDTO>(this.apiUrl, formattedData);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    const request: PasswordChangeRequest = {
      currentPassword,
      newPassword
    };
    return this.http.put(`${this.apiUrl}/change-password`, request);
  }

  getUserCustomId(): Observable<{ customId: string }> {
    return this.http.get<{ customId: string }>(`${this.apiUrl}/custom-id`);
  }

  private formatDateForBackend(dateValue: string): string {
    if (!dateValue) return "";

    try {
      // If it's already in yyyy-MM-dd format, return as is
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        return dateValue;
      }

      // If it's an ISO string, extract just the date part
      if (dateValue.includes("T")) {
        return dateValue.split("T")[0];
      }

      // Try to parse and format
      const date = new Date(dateValue);
      if (!isNaN(date.getTime())) {
        return date.toISOString().split("T")[0];
      }

      return dateValue;
    } catch (error) {
      console.error("Error formatting date:", error);
      return dateValue;
    }
  }
}