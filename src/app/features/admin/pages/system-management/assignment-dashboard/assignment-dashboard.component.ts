import { Component, OnInit, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Subject, takeUntil, forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { AssignmentService } from 'src/app/core/services/assignment-service.service';
import { AcademicYearService } from 'src/app/core/services/academic-year.service';
import { TimetableService } from 'src/app/core/services/timetable.service'; // Import TimetableService
import { ConfirmationDialogComponent } from '../confirmation-dialog.component';

@Component({
  selector: 'app-assignment-dashboard',
  templateUrl: './assignment-dashboard.component.html',
  styleUrls: ['./assignment-dashboard.scss'],
})
export class AssignmentDashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  currentYear = '';
  previousYear = '';
  assignmentState: any = {};
  pendingCandidates: any[] = [];
  continuingStudents: any[] = [];
  assignmentSummary: any = {};
  loading = false;
  success: string | null = null;
  error: string | null = null;
  operationInProgress = false;
  registrationOpen = true;
  registrationMessage: string | null = null;
  registrationEndDate: string | null = null;
  pendingAssignmentsList: any[] = [];
  isTimetableAllowed = true; // New property to track timetable status

  totalAssignments = 0;
  pendingAssignmentsCount = 0;
  continuingStudentsCount = 0;
  lastAssignmentRun: string | null = null;

  constructor(
    private assignmentService: AssignmentService,
    private academicYearService: AcademicYearService,
    private timetableService: TimetableService, // Inject TimetableService
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.initializeData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private initializeData(): void {
    this.loading = true;

    this.academicYearService.getRegistrationConfig()
      .pipe(takeUntil(this.destroy$), catchError((error) => {
        console.error('Error loading registration config', error);
        this.error = 'حدث خطأ أثناء تحميل إعدادات التسجيل';
        this.loading = false;
        return of({
          registrationActive: false,
          withinRegistrationPeriod: false,
          registrationStartDate: '',
          registrationEndDate: '',
          currentAcademicYear: ''
        });
      }))
      .subscribe((config) => {
        this.registrationOpen = config.registrationActive || config.withinRegistrationPeriod;
        this.registrationEndDate = config.registrationEndDate;
        if (this.registrationOpen && this.registrationEndDate) {
          this.registrationMessage = `فترة التسجيل مفتوحة حتى ${this.registrationEndDate}. التسجيل التلقائي غير متاح حالياً.`;
        } else {
          this.registrationMessage = 'فترة التسجيل مغلقة. يمكنك الآن تشغيل التسجيل التلقائي.';
        }

        forkJoin({
          currentYear: this.academicYearService.getCurrentAcademicYear(),
          previousYear: this.academicYearService.getPreviousAcademicYear(),
        })
          .pipe(takeUntil(this.destroy$), catchError((error) => {
            console.error('Error loading academic years', error);
            this.error = 'حدث خطأ أثناء تحميل السنوات الدراسية';
            this.loading = false;
            return of({ currentYear: '', previousYear: '' });
          }))
          .subscribe((years) => {
            this.currentYear = years.currentYear;
            this.previousYear = years.previousYear;

            if (this.currentYear) {
              this.checkTimetableStatus(); // Check timetable status
              this.loadAllData();
            } else {
              this.loading = false;
              this.error = 'لم يتم العثور على السنة الدراسية الحالية';
            }
          });
      });
  }

  private checkTimetableStatus(): void {
    this.timetableService.getAllTimetables().pipe(
      map(timetables => timetables.some(t => t.year === this.currentYear)), // Use currentYear
      takeUntil(this.destroy$),
      catchError(() => {
        this.snackBar.open('خطأ في التحقق من الجدول الزمني', 'إغلاق', { duration: 3000 });
        return of(false);
      })
    ).subscribe({
      next: (exists) => {
        this.isTimetableAllowed = !exists;
        if (!this.isTimetableAllowed) {
          this.snackBar.open('لا يمكن إجراء التسجيل بسبب وجود جدول زمني للسنة الحالية', 'إغلاق', { duration: 5000 });
        }
      },
      error: () => {
        this.isTimetableAllowed = false;
      }
    });
  }




  private loadAssignmentStateData() {
    return this.assignmentService.getAssignmentState().pipe(
      catchError((error) => {
        console.error('Error loading assignment state', error);
        return of({});
      }),
    );
  }

  private loadAssignmentSummaryData() {
    if (!this.currentYear) return of({});
    return this.assignmentService.getAssignmentSummary(this.currentYear).pipe(
      catchError((error) => {
        console.error('Error loading assignment summary', error);
        return of({});
      }),
    );
  }

private loadContinuingStudentsData() {
    if (!this.previousYear) {
        console.error('Previous year not set');
        return of([]);
    }
    return this.assignmentService.getContinuingStudents(this.previousYear).pipe(
        map(response => {
            // Extract continuingStudents array from response
            const students = response.continuingStudents || [];
            console.log('Continuing Students Loaded:', {
                previousYear: this.previousYear,
                count: students.length,
                students: students
            });
            return students;
        }),
        catchError((error) => {
            console.error('Error loading continuing students:', {
                previousYear: this.previousYear,
                error: error.message
            });
            return of([]);
        }),
    );
}

 private loadAllData(): void {
    forkJoin({
        assignmentState: this.loadAssignmentStateData(),
        assignmentSummary: this.loadAssignmentSummaryData(),
        pendingAssignments: this.assignmentService.getPendingCandidates(this.currentYear).pipe(
            catchError((error) => {
                console.error('Error loading pending assignments', error);
                this.error = 'حدث خطأ أثناء تحميل قائمة التسجيلات المعلقة';
                return of({ pendingCandidates: [], count: 0 });
            })
        ),
        continuingStudents: this.loadContinuingStudentsData(),
    })
    .pipe(takeUntil(this.destroy$), catchError((error) => {
        console.error('Error loading dashboard data', error);
        this.error = 'حدث خطأ أثناء تحميل بيانات لوحة التحكم';
        return of({
            assignmentState: {},
            assignmentSummary: {},
            pendingAssignments: { pendingCandidates: [], count: 0 },
            continuingStudents: [],
        });
    }))
    .subscribe((data) => {
        this.assignmentState = data.assignmentState;
        this.assignmentSummary = data.assignmentSummary;
        this.pendingAssignmentsList = data.pendingAssignments.pendingCandidates.map((candidate: any) => ({
            fullName: `${candidate.condidat.nom} ${candidate.condidat.prenom}`,
            category: candidate.category.libelle,
            status: candidate.status,
            academicYear: candidate.academicYear,
            genre: candidate.condidat.genre
        }));
        this.pendingAssignmentsCount = data.pendingAssignments.count;
        this.continuingStudents = data.continuingStudents;
        this.continuingStudentsCount = this.continuingStudents.length;

        console.log('loadAllData Complete:', {
            pendingAssignmentsCount: this.pendingAssignmentsCount,
            continuingStudentsCount: this.continuingStudentsCount,
            hasContinuingStudents: this.hasContinuingStudents,
            continuingStudents: this.continuingStudents
        });

        this.updateStatistics();
        this.loading = false;
    });
}

private updateStatistics(): void {
    this.totalAssignments = this.assignmentSummary.statistics?.totalAssignments || this.assignmentState.totalAssignments || 0;
    this.pendingAssignmentsCount = this.pendingAssignmentsList.length || this.assignmentSummary.pendingCount || this.assignmentState.pendingAssignments || 0;
    this.continuingStudentsCount = this.continuingStudents.length; // Use loaded data
    this.lastAssignmentRun = this.assignmentState.lastAssignmentRun || null;

    console.log('updateStatistics Complete:', {
        continuingStudentsCount: this.continuingStudentsCount,
        hasContinuingStudents: this.hasContinuingStudents
    });
}
  completeAutoAssignment(): void {
    if (!this.isTimetableAllowed) {
      this.showErrorSnackBar('لا يمكن إجراء التسجيل بسبب وجود جدول زمني للسنة الحالية');
      return;
    }
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        title: 'تأكيد التسجيل التلقائي',
        message: 'هل أنت متأكد من بدء عملية التسجيل التلقائي الكاملة؟ لا يمكن التراجع عن هذه العملية.',
        confirmText: 'نعم، ابدأ التسجيل',
        cancelText: 'إلغاء',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.executeCompleteAutoAssignment();
      }
    });
  }

  private executeCompleteAutoAssignment(): void {
    this.operationInProgress = true;
    this.success = null;
    this.error = null;

    this.assignmentService
      .completeAutoAssignment()
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (result: any) => {
          const totalProcessed = result.totalProcessed || 0;
          const continuingProcessed = result.continuingStudents?.processedCount || 0;
          const pendingProcessed = result.pendingCandidates?.processedCount || 0;

          this.success = `تم التسجيل التلقائي بنجاح!
            - إجمالي الطلاب المعالجين: ${totalProcessed}
            - الطلاب المستمرون: ${continuingProcessed}
            - المرشحون الجدد: ${pendingProcessed}`;

          this.operationInProgress = false;
          this.showSuccessSnackBar(this.success);
          this.refreshData();
        },
        (error: any) => {
          console.error('Error in auto assignment', error);
          this.error = error.error?.error || 'حدث خطأ أثناء التسجيل التلقائي';
          this.operationInProgress = false;
          this.showErrorSnackBar(this.error ?? 'حدث خطأ أثناء تسجيل المرشحين المعلقين');
        },
      );
  }

  assignPendingCandidates(): void {
    if (!this.isTimetableAllowed) {
      this.showErrorSnackBar('لا يمكن إجراء التسجيل بسبب وجود جدول زمني للسنة الحالية');
      return;
    }
    if (!this.hasPendingCandidates) {
      this.showInfoSnackBar('لا يوجد مرشحون معلقون للتسجيل');
      return;
    }

    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        title: 'تأكيد تسجيل المرشحين المعلقين',
        message: `سيتم تسجيل ${this.pendingAssignmentsCount} مرشح معلق. هل تريد المتابعة؟`,
        confirmText: 'نعم، سجل المرشحين',
        cancelText: 'إلغاء',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.executeAssignPendingCandidates();
      }
    });
  }

  private executeAssignPendingCandidates(): void {
    this.operationInProgress = true;
    this.success = null;
    this.error = null;

    this.assignmentService
      .assignPendingCandidates()
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (result: any) => {
          const processedCount = result.processedCount || 0;
          const errorCount = result.errorCount || 0;

          this.success = `تم تسجيل ${processedCount} من المرشحين المعلقين بنجاح`;
          if (errorCount > 0) {
            this.success += ` (${errorCount} أخطاء)`;
          }

          this.operationInProgress = false;
          this.showSuccessSnackBar(this.success);
          this.refreshData();
        },
        (error: any) => {
          console.error('Error assigning pending candidates', error);
          this.error = error.error?.error || 'حدث خطأ أثناء تسجيل المرشحين المعلقين';
          this.operationInProgress = false;
          this.showErrorSnackBar(this.error ?? 'حدث خطأ أثناء تسجيل المرشحين المعلقين');
        },
      );
  }

  assignContinuingStudents(): void {
    if (!this.isTimetableAllowed) {
      this.showErrorSnackBar('لا يمكن إجراء التسجيل بسبب وجود جدول زمني للسنة الحالية');
      return;
    }
    if (!this.hasContinuingStudents) {
      this.showInfoSnackBar('لا يوجد طلاب مستمرون للتسجيل');
      return;
    }

    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      width: '400px',
      data: {
        title: 'تأكيد تسجيل الطلاب المستمرين',
        message: `سيتم تسجيل ${this.continuingStudentsCount} طالب مستمر. هل تريد المتابعة؟`,
        confirmText: 'نعم، سجل الطلاب',
        cancelText: 'إلغاء',
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.executeAssignContinuingStudents();
      }
    });
  }

  private executeAssignContinuingStudents(): void {
    this.operationInProgress = true;
    this.success = null;
    this.error = null;

    this.assignmentService
      .assignContinuingStudents()
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        (result: any) => {
          const processedCount = result.processedCount || 0;
          const skippedCount = result.skippedCount || 0;
          const graduatedCount = result.graduatedCount || 0;
          const errorCount = result.errorCount || 0;

          this.success = `تم تسجيل ${processedCount} من الطلاب المستمرين بنجاح`;

          const details = [];
          if (skippedCount > 0) details.push(`${skippedCount} تم تخطيهم`);
          if (graduatedCount > 0) details.push(`${graduatedCount} متخرجون`);
          if (errorCount > 0) details.push(`${errorCount} أخطاء`);

          if (details.length > 0) {
            this.success += ` (${details.join(', ')})`;
          }

          this.operationInProgress = false;
          this.showSuccessSnackBar(this.success);
          this.refreshData();
        },
        (error: any) => {
          console.error('Error assigning continuing students', error);
          this.error = error.error?.error || 'حدث خطأ أثناء تسجيل الطلاب المستمرين';
          this.operationInProgress = false;
          this.showErrorSnackBar(this.error ?? 'حدث خطأ أثناء تسجيل الطلاب المستمرين');
        },
      );
  }

  refreshData(): void {
    this.success = null;
    this.error = null;
    this.checkTimetableStatus(); // Re-check timetable status on refresh
    this.loadAllData();
  }

  viewPendingCandidates(): void {
    this.router.navigate(['/assignments/pending-candidates']);
  }

  viewContinuingStudents(): void {
    this.router.navigate(['/assignments/continuing-students']);
  }

  viewAssignmentSummary(): void {
    this.router.navigate(['/assignments/summary']);
  }

  viewAssignmentHistory(): void {
    this.router.navigate(['/assignments/history']);
  }

  private showSuccessSnackBar(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 5000,
      panelClass: ['success-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  private showErrorSnackBar(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 7000,
      panelClass: ['error-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  private showInfoSnackBar(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 3000,
      panelClass: ['info-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  get hasAssignments(): boolean {
    return this.totalAssignments > 0;
  }

  get hasPendingCandidates(): boolean {
    return this.pendingAssignmentsList.length > 0;
  }

  get hasContinuingStudents(): boolean {
    return this.continuingStudentsCount > 0;
  }

  get assignmentProgress(): number {
    if (this.totalAssignments === 0) return 0;
    const completed = this.totalAssignments - this.pendingAssignmentsCount;
    return Math.round((completed / this.totalAssignments) * 100);
  }

get canRunCompleteAutoAssignment(): boolean {
    return !this.operationInProgress && !this.registrationOpen && this.isTimetableAllowed &&
           (this.hasPendingCandidates || this.hasContinuingStudents);
}
get canRunAssignPendingCandidates(): boolean {
    return !this.operationInProgress && !this.registrationOpen && this.isTimetableAllowed &&
           this.hasPendingCandidates;
}

// Enable "Assign Continuing Students" if there are continuing students
get canRunAssignContinuingStudents(): boolean {
    const canRun = !this.operationInProgress && !this.registrationOpen && this.isTimetableAllowed && this.hasContinuingStudents;
    console.log('canRunAssignContinuingStudents:', {
        canRun,
        operationInProgress: this.operationInProgress,
        registrationOpen: this.registrationOpen,
        isTimetableAllowed: this.isTimetableAllowed,
        hasContinuingStudents: this.hasContinuingStudents,
        continuingStudentsCount: this.continuingStudentsCount
    });
    return canRun;
}

}