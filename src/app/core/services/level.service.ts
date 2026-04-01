import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Level } from '../models/level.models';
import { environment } from 'src/environments/environment';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class LevelService {
  private apiUrl = `${environment.apiUrl}/levels`;

  constructor(private http: HttpClient) { }

  // Get levels with pagination
  getLevels(page: number = 0, size: number = 10): Observable<any> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<any>(this.apiUrl, { params });
  }

  // Search levels with pagination
  searchLevels(keyword: string, page: number = 0, size: number = 10): Observable<any> {
    let params = new HttpParams()
      .set('keyword', keyword)
      .set('page', page.toString())
      .set('size', size.toString());
    return this.http.get<any>(`${this.apiUrl}/search`, { params });
  }

  saveLevel(level: any): Observable<Level> {
    return this.http.post<Level>(this.apiUrl, level);
  }
  
  updateLevel(id: number, level: any): Observable<Level> {
    return this.http.put<Level>(`${this.apiUrl}/${id}`, level);
  }

  getLevel(id: number): Observable<Level> {
    return this.http.get<Level>(`${this.apiUrl}/${id}`);
  }

  deleteLevel(id: number): Observable<string> {
    return this.http.delete<string>(`${this.apiUrl}/${id}`);
  }

  checkLevelExists(libelle: string, categoryId: number): Observable<boolean> {
    let params = new HttpParams()
      .set('libelle', libelle)
      .set('categoryId', categoryId.toString());
    return this.http.get<boolean>(`${this.apiUrl}/exists`, { params });
  }

  getLevelsByCategory(categoryId: number): Observable<Level[]> {
    return this.http.get<Level[]>(`${this.apiUrl}/by-category/${categoryId}`);
  }
}
