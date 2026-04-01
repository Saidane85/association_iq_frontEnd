import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  ApiResponse,
  TimetableRestrictions,
  CategoryDTO,
  Room,
  TimeSlot,
  RestrictionsRequest
} from '../models/timetable-parameter.model';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TimetableParameterService {
  private apiUrl = `${environment.apiUrl}/timetable/parameters`;

  constructor(private http: HttpClient) {}

  getCategories(): Observable<CategoryDTO[]> {
    return this.http.get<ApiResponse<CategoryDTO[]>>(`${this.apiUrl}/categories`).pipe(
      map(response => this.validateResponse(response, 'categories')),
      tap(data => console.log('Fetched categories:', data)),
      catchError(this.handleError('getCategories'))
    );
  }

  getRooms(): Observable<Room[]> {
    return this.http.get<ApiResponse<Room[]>>(`${this.apiUrl}/rooms`).pipe(
      map(response => this.validateResponse(response, 'rooms')),
      tap(data => console.log('Fetched rooms:', data)),
      catchError(this.handleError('getRooms'))
    );
  }

  getTimeSlots(): Observable<TimeSlot[]> {
    return this.http.get<ApiResponse<TimeSlot[]>>(`${this.apiUrl}/time-slots`).pipe(
      map(response => this.validateResponse(response, 'timeSlots')),
      tap(data => console.log('Fetched time slots:', data)),
      catchError(this.handleError('getTimeSlots'))
    );
  }

  getRestrictions(categoryId: number): Observable<TimetableRestrictions> {
    return this.http.get<ApiResponse<TimetableRestrictions>>(`${this.apiUrl}/category/${categoryId}`).pipe(
      map(response => this.validateResponse(response, 'restrictions')),
      tap(data => console.log(`Fetched restrictions for category ${categoryId}:`, data)),
      catchError(this.handleError('getRestrictions'))
    );
  }

  updateRestrictions(categoryId: number, request: RestrictionsRequest): Observable<void> {
    console.log(`Sending update restrictions request for category ${categoryId}:`, request);
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/restrictions/${categoryId}`, request).pipe(
      map(response => {
        if (!response || !response.success) {
          throw new Error(`Invalid response for updateRestrictions: ${JSON.stringify(response)}`);
        }
      }),
      tap(() => console.log(`Updated restrictions for category ${categoryId}`)),
      catchError(this.handleError('updateRestrictions'))
    );
  }

  resetRestrictions(categoryId: number): Observable<void> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/reset/${categoryId}`).pipe(
      map(response => {
        if (!response || !response.success) {
          throw new Error(`Invalid response for resetRestrictions: ${JSON.stringify(response)}`);
        }
      }),
      tap(() => console.log(`Reset restrictions for category ${categoryId}`)),
      catchError(this.handleError('resetRestrictions'))
    );
  }

  private validateResponse<T>(response: ApiResponse<T>, operation: string): T {
    if (!response || !response.success) {
      throw new Error(`Invalid response for ${operation}: ${JSON.stringify(response)}`);
    }
    if (response.data == null && operation !== 'updateRestrictions' && operation !== 'resetRestrictions') {
      throw new Error(`Invalid response for ${operation}: ${JSON.stringify(response)}`);
    }
    return response.data!;
  }

  private handleError(operation: string) {
    return (error: any): Observable<never> => {
      console.error(`${operation} failed:`, error);
      const userMessage = error.error?.message || error.message || 'An error occurred';
      return throwError(() => new Error(userMessage));
    };
  }
}