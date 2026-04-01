import { Component } from '@angular/core';
import { AcademicYearService } from 'src/app/core/services/academic-year.service';
import { ComparisonData, ReleaseResultsStatistics, StaticsResultService, YearSummary } from 'src/app/core/services/statics-result.service';

@Component({
  selector: 'app-statistics-results',
  template: `
    <div class="statistics-container">
      <h2>📊 إحصائيات نتائج الطلاب</h2>
      
      <!-- Year Selector -->
      <div class="year-selector">
        <mat-form-field appearance="outline">
          <mat-label>اختر السنة الأكاديمية</mat-label>
          <mat-select [(ngModel)]="selectedYear" (selectionChange)="onYearChange()">
            <mat-option *ngFor="let year of availableYears" [value]="year">
              {{year}}
            </mat-option>
          </mat-select>
        </mat-form-field>
        
        <button mat-raised-button color="primary" (click)="showComparison = !showComparison">
          {{showComparison ? 'إخفاء المقارنة' : 'عرض المقارنة'}}
        </button>
      </div>

      <!-- Comparison View -->
      <div class="comparison-section" *ngIf="showComparison && comparisonData">
        <h3>🔄 مقارنة السنوات الأكاديمية</h3>
        
        <div class="comparison-grid">
          <!-- Current Year -->
          <div class="year-card current">
            <h4>{{comparisonData.currentYear.academicYear}} (السنة الحالية)</h4>
            <div class="stats-grid">
              <div class="stat-item">
                <span class="number">{{comparisonData.currentYear.totalStudents}}</span>
                <span class="label">إجمالي الطلاب</span>
              </div>
              <div class="stat-item success">
                <span class="number">{{comparisonData.currentYear.totalPassed}}</span>
                <span class="label">الناجحون</span>
              </div>
              <div class="stat-item danger">
                <span class="number">{{comparisonData.currentYear.totalFailed}}</span>
                <span class="label">الراسبون</span>
              </div>
              <div class="stat-item warning">
                <span class="number">{{comparisonData.currentYear.totalGraduated}}</span>
                <span class="label">المتخرجون</span>
              </div>
              <div class="stat-item">
                <span class="number">{{comparisonData.currentYear.overallPassRate}}%</span>
                <span class="label">نسبة النجاح</span>
              </div>
            </div>
          </div>

          <!-- Previous Year -->
          <div class="year-card previous">
            <h4>{{comparisonData.previousYear.academicYear}} (السنة السابقة)</h4>
            <div class="stats-grid">
              <div class="stat-item">
                <span class="number">{{comparisonData.previousYear.totalStudents}}</span>
                <span class="label">إجمالي الطلاب</span>
              </div>
              <div class="stat-item success">
                <span class="number">{{comparisonData.previousYear.totalPassed}}</span>
                <span class="label">الناجحون</span>
              </div>
              <div class="stat-item danger">
                <span class="number">{{comparisonData.previousYear.totalFailed}}</span>
                <span class="label">الراسبون</span>
              </div>
              <div class="stat-item warning">
                <span class="number">{{comparisonData.previousYear.totalGraduated}}</span>
                <span class="label">المتخرجون</span>
              </div>
              <div class="stat-item">
                <span class="number">{{comparisonData.previousYear.overallPassRate}}%</span>
                <span class="label">نسبة النجاح</span>
              </div>
            </div>
          </div>

          <!-- Improvement Indicators -->
          <div class="improvement-card">
            <h4>📈 مؤشرات التحسن</h4>
            <div class="improvement-stats">
              <div class="improvement-item" [ngClass]="getImprovementClass(comparisonData.improvement.studentsChange)">
                <mat-icon>{{getImprovementIcon(comparisonData.improvement.studentsChange)}}</mat-icon>
                <span class="change">{{comparisonData.improvement.studentsChange > 0 ? '+' : ''}}{{comparisonData.improvement.studentsChange}}</span>
                <span class="label">تغيير عدد الطلاب</span>
              </div>
              
              <div class="improvement-item" [ngClass]="getImprovementClass(comparisonData.improvement.passRateChange)">
                <mat-icon>{{getImprovementIcon(comparisonData.improvement.passRateChange)}}</mat-icon>
                <span class="change">{{comparisonData.improvement.passRateChange > 0 ? '+' : ''}}{{comparisonData.improvement.passRateChange.toFixed(1)}}%</span>
                <span class="label">تغيير نسبة النجاح</span>
              </div>
              
              <div class="improvement-item" [ngClass]="getImprovementClass(comparisonData.improvement.graduatesChange)">
                <mat-icon>{{getImprovementIcon(comparisonData.improvement.graduatesChange)}}</mat-icon>
                <span class="change">{{comparisonData.improvement.graduatesChange > 0 ? '+' : ''}}{{comparisonData.improvement.graduatesChange}}</span>
                <span class="label">تغيير عدد المتخرجين</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Current Year Summary -->
      <div class="summary-card" *ngIf="currentYearSummary">
        <h3>📋 ملخص السنة الأكاديمية {{selectedYear}}</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="number">{{currentYearSummary.totalStudents}}</span>
            <span class="label">إجمالي الطلاب</span>
          </div>
          <div class="stat-item success">
            <span class="number">{{currentYearSummary.totalPassed}}</span>
            <span class="label">الناجحون</span>
          </div>
          <div class="stat-item danger">
            <span class="number">{{currentYearSummary.totalFailed}}</span>
            <span class="label">الراسبون</span>
          </div>
          <div class="stat-item warning">
            <span class="number">{{currentYearSummary.totalGraduated}}</span>
            <span class="label">المتخرجون</span>
          </div>
          <div class="stat-item">
            <span class="number">{{currentYearSummary.overallPassRate}}%</span>
            <span class="label">نسبة النجاح</span>
          </div>
        </div>
      </div>
      
      <!-- Detailed Statistics Table -->
      <div class="table-container">
        <h3>📝 تفاصيل النتائج حسب الصف</h3>
        <table class="statistics-table" *ngIf="statistics.length > 0">
          <thead>
            <tr>
              <th>الصف</th>
              <th>الفئة</th>
              <th>إجمالي الطلاب</th>
              <th>الناجحون</th>
              <th>الراسبون</th>
              <th>المتخرجون</th>
              <th>نسبة النجاح</th>
              <th>تاريخ النشر</th>
              <th>نشر بواسطة</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let stat of statistics">
              <td>{{stat.classe?.libelle}}</td>
              <td>{{stat.category?.libelle}}</td>
              <td>{{stat.totalStudents}}</td>
              <td class="success">{{stat.passedCount}}</td>
              <td class="danger">{{stat.failedCount}}</td>
              <td class="warning">{{stat.graduatedCount}}</td>
              <td>{{stat.passRate}}%</td>
              <td>{{formatDate(stat.releasedAt)}}</td>
              <td>{{stat.releasedBy}}</td>
            </tr>
          </tbody>
        </table>
        
        <div class="no-data" *ngIf="statistics.length === 0">
          <mat-icon>info</mat-icon>
          <p>لا توجد إحصائيات للسنة المختارة</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .statistics-container { padding: 20px; max-width: 1200px; margin: 0 auto; }
    
    .year-selector { 
      display: flex; 
      gap: 20px; 
      align-items: center; 
      margin-bottom: 20px; 
      padding: 15px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .comparison-section { 
      margin-bottom: 30px; 
      padding: 20px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .comparison-grid { 
      display: grid; 
      grid-template-columns: 1fr 1fr 300px; 
      gap: 20px; 
      margin-top: 20px;
    }
    
    .year-card { 
      padding: 20px; 
      border-radius: 8px; 
      border: 2px solid #e0e0e0;
    }
    
    .year-card.current { border-color: #4caf50; background: #f8fff8; }
    .year-card.previous { border-color: #2196f3; background: #f8fbff; }
    
    .improvement-card { 
      padding: 20px; 
      border-radius: 8px; 
      background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
      border: 2px solid #ff9800;
    }
    
    .improvement-stats { display: flex; flex-direction: column; gap: 15px; }
    
    .improvement-item { 
      display: flex; 
      align-items: center; 
      gap: 10px; 
      padding: 10px;
      border-radius: 6px;
      background: white;
    }
    
    .improvement-item.positive { color: #4caf50; }
    .improvement-item.negative { color: #f44336; }
    .improvement-item.neutral { color: #666; }
    
    .summary-card { 
      background: white; 
      padding: 20px; 
      border-radius: 8px; 
      margin-bottom: 20px; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .stats-grid { 
      display: grid; 
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); 
      gap: 15px; 
      margin-top: 15px;
    }
    
    .stat-item { 
      text-align: center; 
      padding: 15px; 
      border-radius: 8px; 
      background: #f5f5f5; 
    }
    
    .stat-item.success { background: #e8f5e8; color: #4caf50; }
    .stat-item.danger { background: #ffeaea; color: #f44336; }
    .stat-item.warning { background: #fff3cd; color: #ff9800; }
    
    .number { display: block; font-size: 1.8rem; font-weight: bold; }
    .label { font-size: 0.9rem; margin-top: 5px; display: block; }
    .change { font-size: 1.2rem; font-weight: bold; }
    
    .table-container { 
      background: white; 
      padding: 20px; 
      border-radius: 8px; 
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .statistics-table { 
      width: 100%; 
      border-collapse: collapse; 
      margin-top: 15px;
    }
    
    .statistics-table th, .statistics-table td { 
      padding: 12px; 
      border: 1px solid #ddd; 
      text-align: center; 
    }
    
    .statistics-table th { 
      background: #f5f5f5; 
      font-weight: 600;
    }
    
    .success { color: #4caf50; font-weight: bold; }
    .danger { color: #f44336; font-weight: bold; }
    .warning { color: #ff9800; font-weight: bold; }
    
    .no-data { 
      text-align: center; 
      padding: 40px; 
      color: #666; 
    }
    
    @media (max-width: 768px) {
      .comparison-grid { 
        grid-template-columns: 1fr; 
      }
      
      .stats-grid { 
        grid-template-columns: repeat(2, 1fr); 
      }
      
      .year-selector { 
        flex-direction: column; 
        align-items: stretch; 
      }
    }
  `]

})
export class StatisticsResultsComponent {
 statistics: ReleaseResultsStatistics[] = [];
  currentYearSummary: YearSummary | null = null;
  comparisonData: ComparisonData | null = null;
  availableYears: string[] = [];
  selectedYear: string = '';
  showComparison: boolean = false;

  constructor(
    private StatisticsService: StaticsResultService,
    private academicYearService: AcademicYearService
  ) {}

  ngOnInit() {
    this.loadInitialData();
  }

  loadInitialData() {
    // Get current academic year and load data
    this.academicYearService.getCurrentAcademicYear().subscribe(currentYear => {
      this.selectedYear = currentYear;
      this.loadStatisticsForYear(currentYear);
      this.loadYearSummary(currentYear);
    });

    // Load available years
    this.academicYearService.getAllAcademicYears().subscribe(years => {
      this.availableYears = years;
    });

    // Load comparison data
    this.loadComparisonData();
  }

  onYearChange() {
    this.loadStatisticsForYear(this.selectedYear);
    this.loadYearSummary(this.selectedYear);
  }

  loadStatisticsForYear(year: string) {
    this.StatisticsService.getStatisticsByYear(year).subscribe(data => {
      this.statistics = data;
    });
  }

  loadYearSummary(year: string) {
    this.StatisticsService.getYearSummary(year).subscribe(summary => {
      this.currentYearSummary = summary;
    });
  }

  loadComparisonData() {
    this.StatisticsService.getYearComparison().subscribe(data => {
      this.comparisonData = data;
    });
  }

  getImprovementClass(value: number): string {
    if (value > 0) return 'positive';
    if (value < 0) return 'negative';
    return 'neutral';
  }

  getImprovementIcon(value: number): string {
    if (value > 0) return 'trending_up';
    if (value < 0) return 'trending_down';
    return 'trending_flat';
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('ar-EG');
  }
}
