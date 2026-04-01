import { Injectable } from "@angular/core"
import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http"
import { Observable, catchError, of } from "rxjs"
import { environment } from "../../../environments/environment"
import type { Category, CategoryEnrollmentRequest, Level } from "../models/category.models"
import { getToken } from "./token.service"

@Injectable({
  providedIn: "root",
})
export class CategoryService {
  private apiUrl = `${environment.apiUrl}/categories`

  constructor(private http: HttpClient) {}

  // Helper method to get headers with auth token
  private getHeaders() {
    const token = getToken();
    return {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      })
    };
  }
  getActiveCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/active`)
  }
  getCategoryStatistics(categoryId: number, academicYear: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${categoryId}/statistics/${academicYear}`)
  }
  // Get all categories with error handling
  getCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(this.apiUrl, this.getHeaders())
      .pipe(
        catchError(error => {
          console.error('Error fetching categories:', error);
          // Return empty array in case of error
          return of([]);
        })
      );
  }

  // Get category details
  getCategoryDetails(categoryId: number): Observable<Category> {
    return this.http.get<Category>(`${this.apiUrl}/${categoryId}`, this.getHeaders());
  }

  // Admin: Create category
  createCategory(data: Partial<Category>): Observable<Category> {
    return this.http.post<Category>(this.apiUrl, data, this.getHeaders());
  }

  // Admin: Update category
  updateCategory(categoryId: number, data: Partial<Category>): Observable<Category> {
    return this.http.put<Category>(`${this.apiUrl}/${categoryId}`, data, this.getHeaders());
  }

  // Admin: Delete category
  deleteCategory(categoryId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${categoryId}`, this.getHeaders());
  }

  // Enroll user in category
  enrollUserInCategory(data: CategoryEnrollmentRequest): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/enroll`, data, this.getHeaders());
  }

  // Get categories for a user
  getUserCategories(userId: number, userType: string): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/user/${userType}/${userId}`, this.getHeaders());
  }

  // Get users in a category
  getCategoryUsers(categoryId: number): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/${categoryId}/users`, this.getHeaders());
  }

  searchCategories(keyword: string, page: number, size: number): Observable<any> {
    let params = new HttpParams()
      .set('keyword', keyword)
      .set('page', page.toString())
      .set('size', size.toString());
    
    return this.http.get<any>(`${this.apiUrl}/search`, { params });
  }

  getCategoryById(id: number): Observable<Category> {
    return this.http.get<Category>(`${this.apiUrl}/${id}`);
  }

  getLevelsByCategoryId(categoryId: number): Observable<Level[]> {
    return this.http.get<Level[]>(`${this.apiUrl}/${categoryId}/levels`);
  }

  checkCategoryExists(libelle: string): Observable<boolean> {
    let params = new HttpParams().set('libelle', libelle);
    return this.http.get<boolean>(`${this.apiUrl}/exists`, { params });
  }
}
