import { Component, OnInit, OnDestroy } from "@angular/core";
import { Router } from "@angular/router";
import { MatSnackBar } from "@angular/material/snack-bar";
import { Subject, combineLatest, Observable, of } from "rxjs";
import { takeUntil, finalize, switchMap, tap, catchError } from "rxjs/operators";
import { Timetable, TimetableStatus } from "src/app/core/models/timetable.model";
import { TimetableService } from "src/app/core/services/timetable.service";
import { TimetableStateService } from "src/app/core/services/timetable-state.service";
import { AcademicYearService, RegistrationConfig } from "src/app/core/services/academic-year.service";
import { MatDialog } from "@angular/material/dialog";
import { TimetableParametersComponent } from "../timetable-parameters/timetable-parameters.component";
import { TimeSlotService } from "src/app/core/services/time-slot.service";
import { RoomService } from "src/app/core/services/room.service";
import { UnscheduledOptionsDialogComponent } from "../unscheduled-options/unscheduled-options.component";

@Component({
  selector: "app-timetable-selector",
  templateUrl: "./timetable-selector.component.html",
  styleUrls: ["./timetable-selector.component.scss"],
})
export class TimetableSelectorComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  // Data
  availableYears: string[] = [];
  selectedYear: string | null = null;
  timetablesForYear: Timetable[] = [];
  selectedTimetable: Timetable | null = null;
  currentAcademicYear = "";
  unscheduledClasses: Map<string, string> = new Map();
  showUnscheduled: boolean = false;

  // UI State
  isLoading = false;
  hasError = false;
  errorMessage = "";
  isGenerating = false;

  // Propriété calculée pour accéder à timetablesForYear[0] de manière sécurisée
  get currentTimetable(): Timetable | null {
    return this.timetablesForYear.length > 0 ? this.timetablesForYear[0] : null;
  }

  constructor(
    private dialog: MatDialog,
    private timetableService: TimetableService,
    private timeSlotService: TimeSlotService,
    private roomService: RoomService,
    private stateService: TimetableStateService,
    private academicYearService: AcademicYearService,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadData();
    this.subscribeToState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadData(): void {
    this.isLoading = true;
    this.hasError = false;

    this.academicYearService
      .getCurrentAcademicYear()
      .pipe(
        takeUntil(this.destroy$),
        switchMap((currentYear) => {
          this.currentAcademicYear = currentYear || "";
          return combineLatest([
            this.timetableService.getAllAcademicYears(),
            this.timetableService.getAllTimetables()
          ]);
        }),
        finalize(() => (this.isLoading = false)),
      )
      .subscribe({
        next: ([years, timetables]) => {
          this.availableYears = years;
          this.stateService.setAvailableTimetables(timetables);
          this.restoreOrSetDefaultSelection();
        },
        error: (error) => {
          this.hasError = true;
          this.errorMessage = "فشل في تحميل البيانات";
          this.showSnackbar(this.errorMessage);
        },
      });
  }

  private restoreOrSetDefaultSelection(): void {
    const savedYear = this.stateService.getSelectedYear();

    if (savedYear && this.availableYears.includes(savedYear)) {
      this.selectYear(savedYear);
    } else if (this.currentAcademicYear && this.availableYears.includes(this.currentAcademicYear)) {
      this.selectYear(this.currentAcademicYear);
    } else if (this.availableYears.length > 0) {
      this.selectYear(this.availableYears[0]);
    }
  }

  private subscribeToState(): void {
    this.stateService.selectedYear$.pipe(takeUntil(this.destroy$)).subscribe((year) => {
      this.selectedYear = year;
      if (year) {
        this.loadTimetablesForYear(year);
      }
    });

    this.stateService.selectedTimetable$
      .pipe(takeUntil(this.destroy$))
      .subscribe((timetable) => (this.selectedTimetable = timetable));
  }

private loadTimetablesForYear(year: string): void {
  if (!year) return;

  console.log("🔄 Loading timetables for year:", year);

  this.timetableService
    .getTimetablesForYear(year)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (timetables) => {
        console.log(`✅ Loaded ${timetables.length} timetables for year ${year}`);
        this.timetablesForYear = timetables; // Pas de mock, on utilise directement les données réelles
        if (this.timetablesForYear.length > 0 && !this.selectedTimetable) {
          this.selectTimetable(this.timetablesForYear[0]);
          this.loadUnscheduledClasses(this.timetablesForYear[0].id);
        } else {
          this.selectedTimetable = null; // Aucun timetable sélectionné
          this.unscheduledClasses = new Map(); // Réinitialiser les classes non planifiées
          this.showUnscheduled = false; // Cacher la section des classes non planifiées
          if (year === this.currentAcademicYear) {
            this.showSnackbar(`لا يوجد جدول زمني للسنة ${year}، يمكنك إنشاء واحد جديد`);
          } else {
            this.showSnackbar(`لا يوجد جدول زمني للسنة ${year}`);
          }
        }
      },
      error: (error) => {
        console.error(`❌ Failed to load timetables for year ${year}:`, error);
        this.timetablesForYear = [];
        this.selectedTimetable = null;
        this.unscheduledClasses = new Map();
        this.showUnscheduled = false;
        this.showSnackbar(`فشل في تحميل جداول السنة ${year}`);
      },
    });
}




  selectYear(year: string): void {
    if (year === this.selectedYear) return;

    console.log("📅 Selecting year:", year);
    this.stateService.setSelectedYear(year);
    this.showSnackbar(`تم اختيار السنة: ${year}`);
  }

  selectTimetable(timetable: Timetable): void {
    console.log("📋 Selecting timetable:", timetable);
    this.stateService.setSelectedTimetable(timetable);
    this.showSnackbar(`تم اختيار الجدول: ${timetable.year}`);
  }

  viewTimetable(timetable: Timetable): void {
    console.log(`Navigating to /dashboard/admin/timetables/${timetable.id}`);
    this.selectTimetable(timetable);
    this.router.navigate(["/dashboard/admin/timetables", timetable.id]).then(success => {
      console.log(`Navigation to /dashboard/admin/timetables/${timetable.id} ${success ? 'succeeded' : 'failed'}`);
    }).catch(error => {
      console.error('Navigation error:', error);
    });
  }

  goToParameters(): void {
    if (!this.selectedYear) {
      this.showSnackbar("يرجى اختيار سنة أكاديمية أولاً");
      return;
    }
    this.router.navigate(["/dashboard/admin/timetables/parameters"]);
  }

generateNewTimetable(): void {
  if (!this.selectedYear) {
    this.showSnackbar("يرجى اختيار سنة أكاديمية أولاً");
    return;
  }

  this.isLoading = true;
  this.academicYearService.getRegistrationConfig().pipe(
    takeUntil(this.destroy$),
    switchMap((config: RegistrationConfig) => {
      // Autoriser si AU MOINS UNE des conditions est fausse (OU logique)
      const allowGeneration = !config.registrationActive || !config.withinRegistrationPeriod;
      
      if (!allowGeneration) {
        // Bloquer seulement si LES DEUX sont vraies
        const message = config.registrationEndDate 
          ? `فترة التسجيل مفتوحة حتى ${config.registrationEndDate}`
          : 'التسجيل التلقائي نشط حالياً';
        this.showSnackbar(`لا يمكن إنشاء جدول زمني: ${message}`);
        return of(null);
      }
      
      // Autoriser la génération si au moins une condition est fausse
      return this.openParametersDialog();
    }),
    finalize(() => this.isLoading = false)
  ).subscribe();
}




  private openParametersDialog(): Observable<boolean> {
    const dialogRef = this.dialog.open(TimetableParametersComponent, {
      width: '90%',
      maxWidth: '1200px',
      height: '90%',
      disableClose: true,
      data: { year: this.selectedYear }
    });

    return dialogRef.afterClosed().pipe(
      switchMap(result => {
        if (result?.generate) {
          this.isGenerating = true;
          return this.timetableService.generateTimetableForYear(this.selectedYear!).pipe(
            tap(timetable => {
              this.selectTimetable(timetable);
              this.loadTimetablesForYear(this.selectedYear!);
              this.showSnackbar("تم إنشاء الجدول الزمني بنجاح");
            }),
            switchMap(() => of(true)),
            catchError(error => {
              this.showSnackbar("فشل في إنشاء الجدول الزمني");
              return of(false);
            }),
            finalize(() => this.isGenerating = false)
          );
        } else {
          if (result && !result.generate) {
            this.showSnackbar("تم حفظ القيود أو إلغاء التغييرات");
          }
          return of(false);
        }
      })
    );
  }

  private loadUnscheduledClasses(timetableId: number): void {
  this.timetableService.getUnscheduledClassesWithReason(timetableId)
    .pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (unscheduled) => {
        this.unscheduledClasses = new Map(Object.entries(unscheduled));
        this.showUnscheduled = this.unscheduledClasses.size > 0;
      },
      error: (error) => {
        console.error("❌ Failed to load unscheduled classes:", error);
        this.showSnackbar("فشل في تحميل الفصول غير المجدولة");
      },
    });
}

  handleUnscheduledOptions(timetable: Timetable): void {
    if (!this.unscheduledClasses.size) return;

    const dialogRef = this.dialog.open(UnscheduledOptionsDialogComponent, {
      width: '500px',
      data: { unscheduledClasses: this.unscheduledClasses, timetable }
    });

    dialogRef.afterClosed().pipe(
      takeUntil(this.destroy$),
      switchMap((result) => {
        if (!result) return of(null);

        if (result.action === 'ignore') {
          this.showSnackbar("تم تجاهل الفصول غير المجدولة");
          return of(null);
        } else if (result.action === 'addResources') {
          // Rediriger vers la route sélectionnée
          this.router.navigate([result.path]);
          return of(null);
        } else if (result.action === 'regenerate' && timetable.status === TimetableStatus.DRAFT) {
          this.isGenerating = true;
          return this.timetableService.regenerateForUnscheduledClasses(timetable.id).pipe(
            tap((updatedTimetable) => {
              this.selectTimetable(updatedTimetable);
              this.loadTimetablesForYear(this.selectedYear!);
              this.loadUnscheduledClasses(updatedTimetable.id);
            }),
            finalize(() => this.isGenerating = false)
          );
        } else if (result.action === 'regenerate' && timetable.status !== TimetableStatus.DRAFT) {
          this.showSnackbar("لا يمكن إعادة إنشاء الجدول إلا في وضع التصحيح (DRAFT)");
          return of(null);
        }
        return of(null);
      })
    ).subscribe({
      error: (error) => {
        console.error("❌ Error handling unscheduled options:", error);
        this.showSnackbar("حدث خطأ أثناء معالجة الخيارات");
      }
    });
  }

  publishTimetable(timetable: Timetable): void {
    if (!timetable || timetable.status === TimetableStatus.PUBLISHED) {
      this.showSnackbar("لا يمكن نشر الجدول الزمني: الجدول غير valide ou déjà publié");
      return;
    }

    this.isLoading = true;
    this.timetableService.publishTimetable(timetable.id).pipe(
      takeUntil(this.destroy$),
      tap((updatedTimetable) => {
        this.selectTimetable(updatedTimetable);
        this.loadTimetablesForYear(this.selectedYear!);
        this.showSnackbar(updatedTimetable.warning || "تم نشر الجدول الزمني بنجاح");
      }),
      catchError(error => {
        this.showSnackbar("فشل في نشر الجدول الزمني: " + (error.error?.message || error.message));
        return of(null);
      }),
      finalize(() => this.isLoading = false)
    ).subscribe();
  }

  refreshData(): void {
    this.loadData();
  }

  getStatusDisplayName(status: TimetableStatus): string {
    return this.timetableService.getStatusDisplayName(status);
  }

  getStatusColor(status: TimetableStatus): string {
    return this.timetableService.getStatusColor(status);
  }

  isCurrentYear(year: string): boolean {
    return year === this.currentAcademicYear;
  }

  private showSnackbar(message: string): void {
    this.snackBar.open(message, "إغلاق", { duration: 3000 });
  }
}