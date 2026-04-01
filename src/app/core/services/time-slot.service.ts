import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { TimeSlot } from '../models/time-slot.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TimeSlotService {
  private apiUrl = `${environment.apiUrl}/time-slots`;

  constructor(private http: HttpClient) { }

getAllTimeSlots(): Observable<TimeSlot[]> {
    return this.http.get<TimeSlot[]>(this.apiUrl).pipe(
      tap(timeSlots => console.log('Fetched time slots:', JSON.stringify(timeSlots, null, 2))),
      catchError(this.handleError('getAllTimeSlots', []))
    );
  }
  private handleError<T>(operation = 'operation', result?: T) {
    return (error: any): Observable<T> => {
      console.error(`${operation} failed: ${error.message}`);
      return of(result as T);
    };
  }
  
  getTimeSlotById(id: number): Observable<TimeSlot> {
    return this.http.get<TimeSlot>(`${this.apiUrl}/${id}`);
  }

  createTimeSlot(timeSlot: TimeSlot): Observable<TimeSlot> {
    return this.http.post<TimeSlot>(this.apiUrl, timeSlot);
  }

  updateTimeSlot(id: number, timeSlot: TimeSlot): Observable<TimeSlot> {
    return this.http.put<TimeSlot>(`${this.apiUrl}/${id}`, timeSlot);
  }

  deleteTimeSlot(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
} 