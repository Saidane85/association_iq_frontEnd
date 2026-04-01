import { Component, type OnInit, type OnDestroy } from "@angular/core"
import { Subject, forkJoin, of } from "rxjs"
import { takeUntil, catchError } from "rxjs/operators"
import { AcademicYearService } from "src/app/core/services/academic-year.service"
import { AssignmentService } from "src/app/core/services/assignment-service.service"
import { CategoryService } from "src/app/core/services/category.service"


@Component({
  selector: "app-assignment-summary",
  templateUrl: "./assignment-summary.component.html",
  styleUrls: ["./assignment-summary.component.scss"],
})
export class AssignmentSummaryComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>()

  // Current data
  currentYear = ""
  selectedYear = ""
  availableYears: string[] = []

  // Multi-year data
  yearlyData: Map<string, any> = new Map()
  comparisonMode = false
  selectedYearsForComparison: string[] = []

  // Current year data
  assignmentSummary: any = {}
  categories: any[] = []
  selectedCategory: number | null = null
  categoryAssignments: any[] = []
  assignmentStatistics: any = {}

  // Archive data
  archiveData: any[] = []
  showArchive = false

  // UI states
  loading = false
  error: string | null = null
  success: string | null = null
  verificationInProgress = false

  // Statistics properties
  totalAssignments = 0
  pendingAssignments = 0
  completedAssignments = 0
  totalStudents = 0
  assignmentsByCategory: any[] = []

  // Add Math to component for template access
  Math = Math

  constructor(
    private assignmentService: AssignmentService,
    private academicYearService: AcademicYearService,
    private categoryService: CategoryService,
  ) {}

  ngOnInit(): void {
    this.initializeData()
  }

  ngOnDestroy(): void {
    this.destroy$.next()
    this.destroy$.complete()
  }

  private initializeData(): void {
    this.loading = true
    this.error = null

    forkJoin({
      currentYear: this.academicYearService.getCurrentAcademicYear(),
      availableYears: this.academicYearService.getAllAcademicYears(),
      categories: this.categoryService.getActiveCategories(),
    })
      .pipe(
        takeUntil(this.destroy$),
        catchError((error) => {
          console.error("Error loading initial data:", error)
          this.error = "حدث خطأ أثناء تحميل البيانات الأساسية"
          this.loading = false
          return of({ currentYear: "", availableYears: [], categories: [] })
        }),
      )
      .subscribe((data) => {
        this.currentYear = data.currentYear || ""
        this.selectedYear = this.currentYear

        // Fix: Ensure current year is always in the available years list
        this.availableYears = data.availableYears || []
        this.ensureCurrentYearInList()

        this.categories = data.categories || []

        if (this.currentYear) {
          this.loadYearData(this.currentYear)
        } else {
          this.loading = false
          this.error = "لم يتم العثور على السنة الدراسية الحالية"
        }
      })
  }

  // Fix: Ensure current year is always in the available years list
  private ensureCurrentYearInList(): void {
    if (this.currentYear && !this.availableYears.includes(this.currentYear)) {
      // Add current year at the beginning of the list
      this.availableYears.unshift(this.currentYear)
    }

    // If we still don't have years, generate them
    if (this.availableYears.length === 0 && this.currentYear) {
      this.generateYearsList()
    }

    // Sort years in descending order (newest first)
    this.availableYears.sort((a, b) => {
      const yearA = Number.parseInt(a.split("-")[0])
      const yearB = Number.parseInt(b.split("-")[0])
      return yearB - yearA
    })
  }

  private generateYearsList(): void {
    if (!this.currentYear) return

    const currentYearParts = this.currentYear.split("-").map(Number)
    if (currentYearParts.length === 2) {
      const startYear = currentYearParts[0]
      // Generate 5 years (current + 4 previous)
      this.availableYears = Array.from({ length: 5 }, (_, i) => {
        const year = startYear - i
        return `${year}-${year + 1}`
      })
    } else {
      // Just add current year if we can't parse it
      this.availableYears = [this.currentYear]
    }
  }

  onYearChange(year: string): void {
    this.selectedYear = year
    this.selectedCategory = null
    this.categoryAssignments = []
    this.loadYearData(year)
  }

private loadYearData(year: string): void {
  this.loading = true;
  this.error = null;

  forkJoin({
    summary: this.assignmentService.getAssignmentSummary(year),
    statistics: this.assignmentService.getAssignmentStatistics(year),
  }).pipe(
    takeUntil(this.destroy$),
    catchError((error) => {
      console.error('Error loading data:', error);
      this.error = 'Failed to load data';
      return of({
        summary: { statistics: {} },
        statistics: {}
      });
    })
  ).subscribe({
    next: (data) => {
      console.log('API response:', data); // Debug log
      this.assignmentSummary = data.summary;
      this.assignmentStatistics = data.statistics;
      this.updateStatistics();
    },
    error: (err) => {
      this.loading = false;
      console.error('Subscription error:', err);
    },
    complete: () => {
      this.loading = false;
      console.log('Data loading completed'); // Debug log
    }
  });
}

  // Archive functionality
  toggleArchiveView(): void {
    this.showArchive = !this.showArchive
    if (this.showArchive && this.archiveData.length === 0) {
      this.loadArchiveData()
    }
  }

  private loadArchiveData(): void {
    this.loading = true

    const archiveRequests = this.availableYears.map((year) =>
      this.assignmentService.getAssignmentSummary(year).pipe(
        catchError((error) => {
          console.error(`Error loading archive data for ${year}:`, error)
          return of(null)
        }),
      ),
    )

    forkJoin(archiveRequests)
      .pipe(takeUntil(this.destroy$))
      .subscribe((results) => {
        this.archiveData = this.availableYears
          .map((year, index) => ({
            year,
            data: results[index],
            isCurrentYear: year === this.currentYear,
          }))
          .filter((item) => item.data !== null)

        this.loading = false
      })
  }

  // Comparison functionality
  toggleComparisonMode(): void {
    this.comparisonMode = !this.comparisonMode
    if (!this.comparisonMode) {
      this.selectedYearsForComparison = []
    }
  }

  toggleYearForComparison(year: string): void {
    const index = this.selectedYearsForComparison.indexOf(year)
    if (index === -1) {
      if (this.selectedYearsForComparison.length < 3) {
        this.selectedYearsForComparison.push(year)
        if (!this.yearlyData.has(year)) {
          this.loadYearData(year)
        }
      }
    } else {
      this.selectedYearsForComparison.splice(index, 1)
    }
  }

  isYearSelectedForComparison(year: string): boolean {
    return this.selectedYearsForComparison.includes(year)
  }

  getComparisonData(): any[] {
    return this.selectedYearsForComparison.map((year) => {
      const data = this.yearlyData.get(year)
      return {
        year,
        totalAssignments: data?.statistics?.totalAssignments || 0,
        totalStudents: data?.statistics?.totalStudents || 0,
        pendingAssignments: data?.statistics?.pendingAssignments || 0,
        completedAssignments: (data?.statistics?.totalAssignments || 0) - (data?.statistics?.pendingAssignments || 0),
        categoryBreakdown: data?.statistics?.categoryBreakdown || [],
      }
    })
  }

  // Category functionality
  onCategorySelect(categoryId: number): void {
    this.selectedCategory = categoryId
    this.loadCategoryAssignments(categoryId)
  }

  loadCategoryAssignments(categoryId: number): void {
    if (!this.selectedYear || !categoryId) {
      this.categoryAssignments = []
      return
    }

    this.loading = true

    const selectedCategory = this.categories.find((cat) => cat.id === categoryId)
    if (!selectedCategory) {
      this.loading = false
      return
    }

    this.assignmentService
      .getAssignmentStatistics(this.selectedYear)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (stats) => {
          const categoryData = stats.categoryBreakdown?.find((cb: any) => cb.categoryId === categoryId)

          if (categoryData && categoryData.classAssignments) {
            this.categoryAssignments = categoryData.classAssignments.map((assignment: any) => ({
              ...assignment,
              categoryName: selectedCategory.libelle,
            }))
          } else {
            this.categoryAssignments = []
          }

          this.loading = false
        },
        (error) => {
          console.error("Error loading category assignments", error)
          this.categoryAssignments = []
          this.loading = false
        },
      )
  }

  // Verification functionality
  verifyAssignments(): void {
    if (!this.selectedYear) {
      this.error = "السنة الدراسية غير محددة"
      return
    }

    this.verificationInProgress = true
    this.error = null
    this.success = null

    this.assignmentService
      .verifyAssignments(this.selectedYear)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (result) => {
          const verificationSummary = this.processVerificationResults(result)
          this.success = `تم التحقق من التسجيلات بنجاح:
- إجمالي التسجيلات المتحققة: ${verificationSummary.totalVerified}
- التسجيلات الصحيحة: ${verificationSummary.validAssignments}
- المشاكل المكتشفة: ${verificationSummary.issuesFound}`
          this.verificationInProgress = false
          this.loadYearData(this.selectedYear)
        },
        (error) => {
          console.error("Error verifying assignments:", error)
          this.error = error.error?.message || "حدث خطأ أثناء التحقق من التسجيلات"
          this.verificationInProgress = false
        },
      )
  }

  private processVerificationResults(result: any): any {
    return {
      totalVerified: result.totalVerified || 0,
      validAssignments: result.validAssignments || 0,
      issuesFound: result.issuesFound || 0,
      duplicateAssignments: result.duplicateAssignments || 0,
      missingAssignments: result.missingAssignments || 0,
      invalidClassAssignments: result.invalidClassAssignments || 0,
    }
  }

  // Export functionality
  exportSummary(): void {
    if (!this.assignmentSummary || !this.selectedYear) {
      this.error = "لا توجد بيانات للتصدير"
      return
    }

    this.loading = true
    this.error = null
    this.success = null

    const exportData = {
      academicYear: this.selectedYear,
      generatedAt: new Date().toISOString(),
      summary: this.assignmentSummary,
      statistics: {
        totalAssignments: this.totalAssignments,
        pendingAssignments: this.pendingAssignments,
        completedAssignments: this.completedAssignments,
        totalStudents: this.totalStudents,
      },
      categoryBreakdown: this.assignmentsByCategory,
      categories: this.categories.map((cat) => ({
        id: cat.id,
        name: cat.libelle,
        assignmentCount: cat.assignmentCount || 0,
        studentCount: cat.studentCount || 0,
      })),
    }

    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)

    const link = document.createElement("a")
    link.href = url
    link.download = `assignment-summary-${this.selectedYear}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    this.success = "تم تصدير ملخص التسجيل بنجاح"
    this.loading = false

    setTimeout(() => (this.success = null), 5000)
  }

  exportArchiveReport(): void {
    if (this.archiveData.length === 0) {
      this.error = "لا توجد بيانات أرشيف للتصدير"
      return
    }

    const archiveReport = {
      generatedAt: new Date().toISOString(),
      reportType: "Archive Report",
      years: this.archiveData.map((item) => ({
        year: item.year,
        isCurrentYear: item.isCurrentYear,
        statistics: {
          totalAssignments: item.data?.statistics?.totalAssignments || 0,
          totalStudents: item.data?.statistics?.totalStudents || 0,
          pendingAssignments: item.data?.statistics?.pendingAssignments || 0,
          completedAssignments:
            (item.data?.statistics?.totalAssignments || 0) - (item.data?.statistics?.pendingAssignments || 0),
        },
        categoryBreakdown: item.data?.categoryBreakdown || [],
      })),
    }

    const dataStr = JSON.stringify(archiveReport, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)

    const link = document.createElement("a")
    link.href = url
    link.download = `archive-report-${new Date().getFullYear()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    this.success = "تم تصدير تقرير الأرشيف بنجاح"
    setTimeout(() => (this.success = null), 5000)
  }

  // Utility methods
private updateStatistics(): void {
  console.log('Raw statistics data:', this.assignmentStatistics);
  console.log('Raw summary data:', this.assignmentSummary);

  this.totalAssignments = this.assignmentStatistics?.totalAssignments || 0;
  this.pendingAssignments = this.assignmentStatistics?.pendingAssignments || 0;
  this.totalStudents = this.assignmentStatistics?.totalStudents || 0;
  
  // Safeguard calculation
  this.completedAssignments = Math.max(0, this.totalAssignments - this.pendingAssignments);
  
  console.log('Calculated values:', {
    total: this.totalAssignments,
    pending: this.pendingAssignments,
    completed: this.completedAssignments,
    students: this.totalStudents
  });

  this.assignmentsByCategory = this.assignmentSummary?.categoryBreakdown || [];
}

  refreshData(): void {
    this.success = null
    this.error = null
    this.selectedCategory = null
    this.categoryAssignments = []
    this.yearlyData.clear()
    this.archiveData = []
    this.initializeData()
  }

  getCategoryAssignmentCount(categoryId: number): number {
    const categoryBreakdown = this.assignmentsByCategory.find((cb: any) => cb.categoryId === categoryId)
    return categoryBreakdown?.totalAssignments || 0
  }

  getCategoryStudentCount(categoryId: number): number {
    const categoryBreakdown = this.assignmentsByCategory.find((cb: any) => cb.categoryId === categoryId)
    return categoryBreakdown?.totalStudents || 0
  }

  getAssignmentProgress(): number {
    if (this.totalAssignments === 0) return 0
    return Math.round((this.completedAssignments / this.totalAssignments) * 100)
  }

  hasAssignmentData(): boolean {
    return this.totalAssignments > 0 || Object.keys(this.assignmentSummary).length > 0
  }

  hasCategoryData(): boolean {
    return this.categories.length > 0
  }

  getSelectedCategoryName(): string {
    if (!this.selectedCategory) return ""
    const category = this.categories.find((cat) => cat.id === this.selectedCategory)
    return category?.libelle || ""
  }

  getGenderDisplay(genre: string): string {
    switch (genre) {
      case "MALE":
        return "ذكور"
      case "FEMALE":
        return "إناث"
      default:
        return "مختلط"
    }
  }

  getStatusDisplay(status: string): string {
    switch (status) {
      case "ACTIVE":
        return "نشط"
      case "EMPTY":
        return "فارغ"
      case "PENDING":
        return "معلق"
      default:
        return status || "غير محدد"
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case "ACTIVE":
        return "badge-success"
      case "EMPTY":
        return "badge-secondary"
      case "PENDING":
        return "badge-warning"
      default:
        return "badge-secondary"
    }
  }
}
