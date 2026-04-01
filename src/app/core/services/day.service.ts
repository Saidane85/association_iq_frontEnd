import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class DayService {
  private apiUrl = `${environment.apiUrl}/days`;
  private staticDays: string[] = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday'
  ];

  constructor(private http: HttpClient) { }

  getAllDays(): Observable<string[]> {
    return this.http.get<string[]>(this.apiUrl).pipe(
      tap(days => console.log('Fetched days:', JSON.stringify(days, null, 2))),
      catchError(this.handleError('getAllDays', this.staticDays))
    );
  }

  private handleError<T>(operation = 'operation', result?: T) {
    return (error: any): Observable<T> => {
      console.error(`${operation} failed: ${error.message}`);
      return of(result as T);
    };
  }
}