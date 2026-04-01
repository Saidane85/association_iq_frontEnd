import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin, combineLatest } from 'rxjs';
import { map, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AcademicYearService } from './academic-year.service';
export interface ReleaseResultsStatistics {
  id: number;
  classe: { id: number; libelle: string };
  category: { id: number; libelle: string };
  academicYear: string;
  totalStudents: number;
  passedCount: number;
  failedCount: number;
  graduatedCount: number;
  notifiedCount: number;
  passRate: number;
  releasedBy: string;
  releasedAt: string;
  errorsCount: number;
  errorDetails?: string;
}

export interface YearSummary {
  totalStudents: number;
  totalPassed: number;
  totalFailed: number;
  totalGraduated: number;
  overallPassRate: number;
  academicYear: string;
}

export interface ComparisonData {
  currentYear: YearSummary;
  previousYear: YearSummary;
  improvement: {
    studentsChange: number;
    passRateChange: number;
    graduatesChange: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class StaticsResultService {

 private apiUrl = `${environment.apiUrl}/statistics`;

  constructor(
    private http: HttpClient,
    private academicYearService: AcademicYearService
  ) {}

  // Get statistics for a specific year
  getStatisticsByYear(year: string): Observable<ReleaseResultsStatistics[]> {
    return this.http.get<ReleaseResultsStatistics[]>(`${this.apiUrl}/release-results/year/${year}`);
  }

  // Get year summary
  getYearSummary(year: string): Observable<YearSummary> {
    return this.http.get<YearSummary>(`${this.apiUrl}/release-results/summary/${year}`).pipe(
      map(summary => ({ ...summary, academicYear: year }))
    );
  }

  // Get comparison between current and previous year
  getYearComparison(): Observable<ComparisonData> {
    return combineLatest([
      this.academicYearService.getCurrentAcademicYear(),
      this.academicYearService.getPreviousAcademicYear()
    ]).pipe(
      map(([currentYear, previousYear]) => {
        return forkJoin({
          currentYear: this.getYearSummary(currentYear),
          previousYear: this.getYearSummary(previousYear)
        }).pipe(
          map(({ currentYear: currentSummary, previousYear: previousSummary }) => {
            const improvement = {
              studentsChange: currentSummary.totalStudents - previousSummary.totalStudents,
              passRateChange: currentSummary.overallPassRate - previousSummary.overallPassRate,
              graduatesChange: currentSummary.totalGraduated - previousSummary.totalGraduated
            };

            return {
              currentYear: currentSummary,
              previousYear: previousSummary,
              improvement
            };
          })
        );
      }),
      // Flatten the nested observable
      map(obs => obs)
    ).pipe(
      // Execute the inner observable
      switchMap(obs => obs)
    );
  }

  // Get all available years with statistics
  getAvailableYears(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/release-results/available-years`);
  }

  // Get statistics for multiple years
  getMultiYearStatistics(years: string[]): Observable<{ [year: string]: YearSummary }> {
    const requests = years.map(year => 
      this.getYearSummary(year).pipe(
        map(summary => ({ year, summary }))
      )
    );

    return forkJoin(requests).pipe(
      map(results => {
        const data: { [year: string]: YearSummary } = {};
        results.forEach(({ year, summary }) => {
          data[year] = summary;
        });
        return data;
      })
    );
  }
}
