import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatPaginator } from '@angular/material/paginator';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatInputModule } from '@angular/material/input';
import { environment } from 'src/environments/environment';

// Interfaces
interface Category { id: number; libelle: string; active: boolean; }
interface Level { id: number; libelle: string; category: Category; }
interface Classe { id: number; libelle: string; level: Level; genre: string; }
interface ExamType { id: number; libelle: string; category: Category; }
interface Condidat { id: number; nom: string; medicalConditions: string | null; familyStatus: string | null; }
interface ExamResult {
  id: number;
  student: Condidat;
  examType: ExamType;
  score: number;
  status: string;
}
interface TeacherNote {
  id: number;
  student: Condidat;
  note: string;
}
interface JuryInputDTO {
  studentId: number;
  categoryId: number;
  classeId: number;
  decision: string;
  comments?: string;
}
interface JuryDecisionResponse {
  recordedCount: number;
  skippedRecords: string[];
  errors?: string[];
}
interface ReleaseResultsResponse {
  notifiedCount: number;
  graduatedCount: number;
  passedCount: number;
  failedCount: number;
  totalStudents: number;
  passRate: number;
  errors: string[];
}
interface StudentData {
  student: Condidat;
  results: ExamResult[];
  notes: TeacherNote[];
  juryDecision: FormGroup | null;
  totalScore: string;
}

@Component({
  selector: 'app-student-management',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    MatTableModule,
    MatSelectModule,
    MatFormFieldModule,
    MatButtonModule,
    MatSnackBarModule,
    MatPaginatorModule,
    MatSlideToggleModule,
    MatIconModule,
    MatTooltipModule,
    MatInputModule
  ],
  templateUrl: './student-management.component.html',
  styleUrls: ['./student-management.component.scss']
})
export class StudentManagementComponent implements OnInit, AfterViewInit, OnDestroy {
  categories: Category[] = [];
  levels: Level[] = [];
  classes: Classe[] = [];
  studentDataSource = new MatTableDataSource<StudentData>();
  juryForm: FormGroup;
  fullView = false; // Default to decision-only view
  decisionOnlyColumns: string[] = ['studentId', 'studentName', 'juryDecision', 'comments'];
  selectedCategory: number | null = null;
  selectedLevel: number | null = null;
  selectedClass: number | null = null;
  allResultsEntered = false;
  allResultsSubmitted = false;
  decisionsSaved = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  private destroy$ = new Subject<void>();

  constructor(
    private http: HttpClient,
    private fb: FormBuilder,
    private snackBar: MatSnackBar
  ) {
    this.juryForm = this.fb.group({
      decisions: this.fb.array([])
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  ngAfterViewInit(): void {
    if (this.paginator) {
      this.studentDataSource.paginator = this.paginator;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCategories(): void {
    this.http.get<Category[]>(`${environment.apiUrl}/categories/active`).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.categories = data;
        if (data.length === 0) this.showError('لا توجد فئات متاحة');
      },
      error: (err) => {
        console.error('Error loading categories:', err);
        this.showError('خطأ في تحميل الفئات');
      }
    });
  }

  loadLevels(categoryId: number): void {
    if (!categoryId) {
      this.levels = [];
      this.classes = [];
      this.selectedLevel = null;
      this.selectedClass = null;
      this.studentDataSource.data = [];
      this.decisions.clear();
      this.allResultsEntered = false;
      this.allResultsSubmitted = false;
      this.decisionsSaved = false;
      return;
    }
    this.selectedCategory = categoryId;
    this.levels = [];
    this.classes = [];
    this.selectedLevel = null;
    this.selectedClass = null;
    this.studentDataSource.data = [];
    this.decisions.clear();
    this.allResultsEntered = false;
    this.allResultsSubmitted = false;
    this.decisionsSaved = false;
    this.http.get<Level[]>(`${environment.apiUrl}/levels/by-category/${categoryId}`).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.levels = data;
        if (data.length === 0) this.showError('لا توجد مستويات لهذه الفئة');
      },
      error: (err) => {
        console.error('Error loading levels:', err);
        this.showError('خطأ في تحميل المستويات');
      }
    });
  }

private categoryMaxScores: { [categoryId: number]: number } = {
  // Hardcoded for now; replace with backend data if available
  2: 100, // Category ID 1 uses 100-point scale
  3: 20   // Category ID 2 uses 20-point scale
  // Add more as needed
};


  loadClasses(levelId: number): void {
    if (!levelId) {
      this.classes = [];
      this.selectedClass = null;
      this.studentDataSource.data = [];
      this.decisions.clear();
      this.allResultsEntered = false;
      this.allResultsSubmitted = false;
      this.decisionsSaved = false;
      return;
    }
    this.selectedLevel = levelId;
    this.classes = [];
    this.selectedClass = null;
    this.studentDataSource.data = [];
    this.decisions.clear();
    this.allResultsEntered = false;
    this.allResultsSubmitted = false;
    this.decisionsSaved = false;
    this.http.get<Classe[]>(`${environment.apiUrl}/class-management/level/${levelId}`).pipe(takeUntil(this.destroy$)).subscribe({
      next: (data) => {
        this.classes = data;
        if (data.length === 0) this.showError('لا توجد صفوف لهذا المستوى');
      },
      error: (err) => {
        console.error('Error loading classes:', err);
        this.showError('خطأ في تحميل الصفوف');
      }
    });
  }

  toggleView(): void {
    this.fullView = !this.fullView;
  }

 loadStudentData(): void {
  if (!this.selectedClass || !this.selectedCategory) {
    this.showError('يرجى اختيار الفئة والصف');
    return;
  }

  this.http.get<Condidat[]>(`${environment.apiUrl}/class-management/${this.selectedClass}/students`).pipe(takeUntil(this.destroy$)).subscribe({
    next: (students) => {
      const studentData: StudentData[] = students.map(student => {
        const juryDecision = this.fb.group({
          studentId: [student.id, [Validators.required, Validators.min(1)]],
          studentName: [student.nom, { disabled: true }],
          categoryId: [this.selectedCategory, [Validators.required, Validators.min(1)]],
          classeId: [this.selectedClass, [Validators.required, Validators.min(1)]],
          decision: ['', Validators.required],
          comments: ['']
        });
        return {
          student,
          results: [],
          notes: [],
          juryDecision,
          totalScore: '0/0' // Initialize
        };
      });

      this.http.get<ExamResult[]>(`${environment.apiUrl}/exams/results/class/${this.selectedClass}?groupByStudent=false`).pipe(takeUntil(this.destroy$)).subscribe({
        next: (results) => {
          studentData.forEach(student => {
            student.results = results.filter(r => r.student.id === student.student.id);
            // Calculate total score
            if (student.results.length > 0) {
              const total = student.results.reduce((sum, result) => sum + result.score, 0);
              const examCount = student.results.length;
              const categoryId = student.results[0].examType.category.id;
              const maxScore = this.categoryMaxScores[categoryId] || 100; // Fallback to 100 if unknown
              student.totalScore = `${total}/${examCount * maxScore}`;
            }
          });

          this.allResultsEntered = students.length > 0 && studentData.every(student => student.results.length > 0);
          this.allResultsSubmitted = this.allResultsEntered && studentData.every(student =>
            student.results.every(result => result.status === 'SUBMITTED')
          );

          if (!this.allResultsSubmitted) {
            this.showError('نتائج الامتحانات لم تُقدم بعد من قِبل الوكيل. يرجى الانتظار.');
          }

          // Rest of the method remains unchanged
          this.http.get<{ [key: number]: TeacherNote[] }>(`${environment.apiUrl}/exams/teacher-notes/class/${this.selectedClass}`).pipe(takeUntil(this.destroy$)).subscribe({
            next: (notesData) => {
              const notes = Object.values(notesData).flat();
              studentData.forEach(student => {
                student.notes = notes.filter(n => n.student.id === student.student.id);
              });
              this.studentDataSource.data = studentData;
              this.decisions.clear();
              studentData.forEach(student => {
                if (student.juryDecision) {
                  this.decisions.push(student.juryDecision);
                }
              });
            },
            error: (err) => {
              console.error('Error loading teacher notes:', err);
              this.showError('خطأ في تحميل ملاحظات المعلم');
            }
          });
        },
        error: (err) => {
          console.error('Error loading exam results:', err);
          this.showError('خطأ في تحميل النتائج');
        }
      });
    },
    error: (err) => {
      console.error('Error loading students:', err);
      this.showError('خطأ في تحميل الطلاب');
    }
  });
}
  get decisions(): FormArray {
    return this.juryForm.get('decisions') as FormArray;
  }

  submitJuryDecisions(): void {
    if (this.juryForm.invalid) {
      this.showError('يرجى ملء جميع قرارات اللجنة');
      this.decisions.controls.forEach(control => control.get('decision')?.markAsTouched());
      return;
    }
    if (!this.allResultsEntered) {
      this.showError('نتائج الامتحانات غير مقدمة');
      return;
    }
    if (!this.allResultsSubmitted) {
      this.showError('نتائج الامتحانات لم تُقدم بعد من قِبل الوكيل');
      return;
    }
    const decisions: JuryInputDTO[] = this.decisions.controls.map(control => ({
      studentId: control.get('studentId')?.value,
      categoryId: control.get('categoryId')?.value,
      classeId: control.get('classeId')?.value,
      decision: control.get('decision')?.value,
      comments: control.get('comments')?.value || undefined
    }));
    const headers = new HttpHeaders({ 'X-Recorded-By': 'admin_user' });
    console.log('Submitting jury decisions:', { decisions, headers });
    this.http.post<JuryDecisionResponse>(`${environment.apiUrl}/exams/jury-decisions/bulk`, decisions, { headers }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response) => {
        console.log('Jury decisions response:', response);
        if (response.errors?.length) {
          this.showError(`خطأ: ${response.errors.join(', ')}`);
          return;
        }
        this.decisionsSaved = true;
        const message = `تم تسجيل ${response.recordedCount} قرارات بنجاح` +
          (response.skippedRecords.length ? `\nالسجلات التي تم تخطيها: ${response.skippedRecords.join(', ')}` : '');
        this.snackBar.open(message, 'إغلاق', { duration: 5000 });
      },
      error: (err) => {
        console.error('Error submitting jury decisions:', err);
        const errorMessage = err.error?.message || 'خطأ في إرسال قرارات اللجنة';
        this.showError(errorMessage);
      }
    });
  }

  releaseResults(): void {
    if (!this.selectedClass) {
      this.showError('يرجى اختيار صف');
      return;
    }
    if (!this.allResultsEntered) {
      this.showError('يرجى التأكد من تسجيل جميع النتائج قبل النشر');
      return;
    }
    if (!this.allResultsSubmitted) {
      this.showError('نتائج الامتحانات لم تُقدم بعد من قِبل الوكيل');
      return;
    }
    if (!this.decisionsSaved) {
      this.showError('يرجى إرسال قرارات اللجنة قبل النشر');
      return;
    }
    const headers = new HttpHeaders({ 'X-Released-By': 'admin_user' });
    this.http.post<ReleaseResultsResponse>(`${environment.apiUrl}/exams/results/release/${this.selectedClass}`, {}, { headers }).pipe(takeUntil(this.destroy$)).subscribe({
      next: (response) => {
        const message = `تم نشر النتائج بنجاح:\n` +
          `- عدد الطلاب: ${response.totalStudents}\n` +
          `- الناجحون: ${response.passedCount}\n` +
          `- الراسبون: ${response.failedCount}\n` +
          `- المتخرجون: ${response.graduatedCount}\n` +
          `- نسبة النجاح: ${response.passRate}%\n` +
          (response.errors.length ? `الأخطاء: ${response.errors.join(', ')}` : '');
        this.snackBar.open(message, 'إغلاق', { duration: 7000 });
        this.loadStudentData();
      },
      error: (err) => {
        console.error('Error releasing results:', err);
        this.showError('خطأ في نشر النتائج');
      }
    });
  }

  isJuryDecisionsReady(): boolean {
    try {
      const hasStudents = this.studentDataSource.data.length > 0;
      const allDecisionsFilled = this.decisions.controls.every(control => {
        const decision = control.get('decision')?.value;
        return !!decision;
      });
      const isReady = hasStudents && allDecisionsFilled && this.allResultsSubmitted;
      console.log('isJuryDecisionsReady:', JSON.stringify({
        hasStudents,
        allDecisionsFilled,
        allResultsSubmitted: this.allResultsSubmitted,
        decisions: this.decisions.controls.map((control, i) => ({
          studentId: control.get('studentId')?.value,
          decision: control.get('decision')?.value
        })),
        isReady
      }, null, 2));
      return isReady;
    } catch (error) {
      console.error('Error in isJuryDecisionsReady:', error);
      return false;
    }
  }

  resetFilters(): void {
    this.selectedCategory = null;
    this.selectedLevel = null;
    this.selectedClass = null;
    this.levels = [];
    this.classes = [];
    this.studentDataSource.data = [];
    this.decisions.clear();
    this.allResultsEntered = false;
    this.allResultsSubmitted = false;
    this.decisionsSaved = false;
    this.loadCategories();
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 3000 });
  }

  private showMessage(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 3000 });
  }

    baseColumns = ["studentInfo", "totalScore", "juryDecision", "comments"]
  fullViewColumns = [
    "studentInfo",
    "totalScore",
    "examResults",
    "teacherNotes",
    "medicalConditions",
    "familyStatus",
    "juryDecision",
    "comments",
  ]

  get displayedColumns(): string[] {
    if (this.fullView) {
      return [
        "studentInfo",
        "examResults",
        "teacherNotes",
        "medicalConditions",
        "familyStatus",
        "juryDecision",
        "comments",
      ]
    } else {
      return this.compactColumns
    }
  }

  // Method to get displayed columns based on view mode
  getDisplayedColumns(): string[] {
    return this.fullView ? this.fullViewColumns : this.baseColumns
  }
  // Compact columns - only essential ones visible
  compactColumns = ["studentInfo", "resultsNotes", "status", "juryDecision", "comments"]
  // Selected student for details panel
 selectedStudent: any = null

  // Select student to show details
  selectStudent(student: any) {
    this.selectedStudent = this.selectedStudent?.student?.id === student.student?.id ? null : student
  }
  // TrackBy functions for better performance and type safety
  trackByResultId(index: number, result: any): number {
    return result?.id || index
  }
  getFirstTwoResults(results: any[]): any[] {
    return results.slice(0, 2)
  }

  trackByNoteId(index: number, note: any): number {
    return note?.id || index
  }
 getFirstNote(notes: any[]): any[] {
    return notes.slice(0, 1)
  }

  getExamTypeLabel(result: any): string {
    return result?.examType?.libelle || "غير محدد"
  }

  getResultScore(result: any): number {
    return result?.score || 0
  }

  getNoteText(note: any): string {
    return note?.note || ""
  }
  trackByStudentId(index: number, item: any): number {
    return item?.student?.id || index
  }
}