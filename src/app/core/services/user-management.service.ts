// src/app/core/services/user-management.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { UserDTO } from '../models/user.models';
import { Role } from '../models/enums';

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

@Injectable({
  providedIn: 'root',
})
export class UserManagementService {
  private apiUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient) {}

  getAllUsers(
    page: number = 0,
    size: number = 10,
    active?: boolean,
    role?: Role
  ): Observable<PaginatedResponse<UserDTO>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    if (active !== undefined) {
      params = params.set('active', active.toString());
    }
    if (role) {
      params = params.set('role', role);
    }
    return this.http.get<PaginatedResponse<UserDTO>>(this.apiUrl, { params });
  }

  softDeleteUser(userId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${userId}`);
  }

  restoreUser(userId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/${userId}/restore`, {});
  }

  addCategoryToCandidate(candidateId: number, categoryId: number): Observable<any> {
    return this.http.post(`${environment.apiUrl}/admin/candidate/${candidateId}/category/${categoryId}`, {});
  }
}