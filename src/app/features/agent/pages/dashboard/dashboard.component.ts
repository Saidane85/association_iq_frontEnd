import { Component, OnInit, OnDestroy, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { catchError, finalize, forkJoin, map, Observable, of, Subject, switchMap, takeUntil } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth.service';
import { AgentService } from 'src/app/core/services/agent.service';
import { TimetableService } from 'src/app/core/services/timetable.service';
import { AcademicYearService } from 'src/app/core/services/academic-year.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { MatTableDataSource } from '@angular/material/table';
import { ClassSession, Room, Teacher, TimeSlot, Timetable, TimetableStatus } from 'src/app/core/models/timetable.model';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Session } from 'src/app/core/models/session.models';
import { DayService } from "src/app/core/services/day.service"; // ← NEW
import { TimeSlotService } from 'src/app/core/services/time-slot.service';

// Interfaces for type safety
interface Category {
  id: number;
  libelle: string;
  active: boolean;
}

interface Level {
  id: number;
  libelle: string;
  category: Category;
}

interface Classe {
  id: number;
  libelle: string;
  level: Level;
  genre: string;
}

interface ExamType {
  id: number;
  libelle: string;
  category: Category;
}

interface Condidat {
  id: number;
  nom: string;
  medicalConditions: string | null;
  familyStatus: string | null;
}

interface ExamResult {
  id: number;
  studentId: number;
  studentName: string;
  examTypeId: number;
  examTypeName: string;
  score: number;
  status: string;
}

interface User {
  id: number;
  username: string | null;
  email: string | null;
  prenom: string | null;
  nom: string | null;
  telephone: string | null;
  adresse: string | null;
  dateNaissance: string | null;
  cin: string | null;
  position: string | null;
  role: string;
  active: boolean;
}



interface StudentData {
  student: Condidat;
  score?: number;
}

interface ProfileUpdateData {
  username?: string | null;
  email?: string | null;
  prenom?: string | null;
  nom?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  dateNaissance?: string | null;
  cin?: string | null;
}

interface PasswordChangeData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class DashboardComponent implements OnInit, OnDestroy {
  // Core properties
  private apiUrl = `${environment.apiUrl}`;
  private destroy$ = new Subject<void>();
  user: User | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private agentService: AgentService,
    private timetableService: TimetableService,
    private academicYearService: AcademicYearService,
    private http: HttpClient,
    private snackBar: MatSnackBar,
    private dayService: DayService,
    private timeSlotService: TimeSlotService,
  

    private fb: FormBuilder
  ) {
    // Initialize profile form
    this.profileForm = this.fb.group({
      username: ['', [Validators.pattern(/^[a-zA-Z0-9._-]+$/)]],
      email: ['', [Validators.email]],
      prenom: [''],
      nom: [''],
      telephone: ['', [Validators.pattern(/^\+?[0-9]{8,15}$/)]],
      dateNaissance: ['', [Validators.pattern(/^\d{4}-\d{2}-\d{2}$/)]],
      cin: [''],
      position: [''],
    });

    // Initialize password form
    this.passwordForm = this.fb.group(
      {
        currentPassword: ['', Validators.required],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmPassword: ['', Validators.required],
      },
      { validators: this.mustMatchValidator }
    );
  }

  // -----------------------------------
  // TIMETABLE-RELATED PROPERTIES AND METHODS
  // -----------------------------------
  timetableId: number = 0;
  timetable: Timetable | null = null;
  sessions: Session[] = [];
  filteredSessions: Session[] = [];
  timeSlots: TimeSlot[] = [];
  days: string[] = [];
  sortedDays: string[] = [];
  rooms: Room[] = [];
  teachers: Teacher[] = [];
  categoriesT: string[] = [];
  gridData: { [key: string]: Session[] } = {};
  noTimetableFound = false;
  isLoading = true;
  isLocked = false;
  viewMode: "day" | "room" = "day";

 // Filters
  selectedCategory = "";
  selectedDay = "";
  selectedTeacherId: number | null = null;

  // Day configuration
  private dayOrder: { [key: string]: number } = {
    Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, 
    Friday: 5, Saturday: 6, Sunday: 7
  };


  // ========================
  // CORE TIMETABLE METHODS
  // ========================
  loadCurrentYearPublishedTimetable(): void {
    this.isLoading = true;
    this.noTimetableFound = false;

    this.academicYearService.getCurrentAcademicYear().pipe(
      switchMap(year => this.timetableService.getTimetablesByYear(year)),
      map(timetables => {
        const publishedTimetable = timetables.find(t => t.status === TimetableStatus.PUBLISHED);
        if (!publishedTimetable) throw new Error('No published timetable');
        return publishedTimetable;
      }),
      switchMap(timetable => {
        this.timetable = timetable;
        this.timetableId = timetable.id;
        this.isLocked = timetable.locked || false;
        
        return forkJoin({
          teachers: this.timetableService.getTeachers(),
          rooms: this.timetableService.getRooms(),
          days: this.dayService.getAllDays(),
          timeSlots: this.timeSlotService.getAllTimeSlots(),
          sessions: this.timetableService.getFullTimetable(timetable.id)
        });
      }),
      finalize(() => this.isLoading = false)
    ).subscribe({
      next: ({ teachers, rooms, days, timeSlots, sessions }) => {
        this.teachers = teachers;
        this.rooms = rooms;
        this.days = days;
        this.timeSlots = timeSlots;
this.sessions = this.convertToSessionFormat(sessions as unknown as ClassSession[], rooms, teachers);        this.filteredSessions = [...this.sessions];
this.categoriesT = [...new Set(this.sessions.map(s => s.categoryName).filter((name): name is string => !!name))];        this.sortDays();
        this.buildGridData();
      },
      error: () => {
        this.noTimetableFound = true;
        this.showSnackbar('لا يوجد جدول منشور للسنة الحالية');
      }
    });
  }





private convertToSessionFormat(classSessions: ClassSession[], rooms: Room[], teachers: Teacher[]): Session[] {
  return classSessions.map((cs) => {
    const room = rooms.find((r) => r.id === cs.roomId);
    const teacher = cs.teacherId ? teachers.find((t) => t.id === cs.teacherId) : undefined;

    return {
      id: cs.id,
      day: cs.day,
      timetableId: cs.timetableId,
      timeSlotId: cs.timeSlotId,
      timeSlotName: cs.timeSlotName,
      timeSlotStartTime: cs.timeSlotStartTime,
      timeSlotEndTime: cs.timeSlotEndTime,
      className: cs.className,
      classeName: cs.className,
      roomName: cs.roomName,
      roomId: cs.roomId,
      roomCapacity: room?.capacite,
      roomType: (room as any)?.type,
      mosqueName: (room as any)?.mosquee?.libelle,
      teacherId: cs.teacherId,
      teacherName: cs.teacherName,
      categoryName: cs.categoryName,
      levelName: cs.levelName,
      room: room || {
        id: cs.roomId,
        libelle: cs.roomName,
        name: cs.roomName,
        capacite: 0,
      },
      timeSlot: {
        id: cs.timeSlotId,
        nameAr: cs.timeSlotName || `الحصة ${cs.timeSlotId}`,
        name: cs.timeSlotName || `Slot ${cs.timeSlotId}`,
        startTime: cs.timeSlotStartTime || "",
        endTime: cs.timeSlotEndTime || "",
      },
      hasConflicts: false,
      manualEdit: false,
      teacherAvailable: true,
      categoryDayValid: true,
      roomAllowedForCategory: true,
      // Add missing ClassSession properties
      classId: cs.classId,
      categoryId: cs.categoryId,
      levelId: cs.levelId
    };
  });
}
  private sortDays(): void {
    this.sortedDays = [...this.days].sort((a, b) => 
      (this.dayOrder[a] || 999) - (this.dayOrder[b] || 999)
    );
  }

  buildGridData(): void {
    this.gridData = {};
    if (this.viewMode === "day") {
      this.buildDayViewGrid();
    } else {
      this.buildRoomViewGrid();
    }
  }

  private buildDayViewGrid(): void {
    this.sortedDays.forEach(day => {
      this.timeSlots.forEach(slot => {
        const key = `${day}-${slot.id}`;
        this.gridData[key] = this.filteredSessions.filter(s => 
          s.day === day && s.timeSlotId === slot.id
        );
      });
    });
  }

  private buildRoomViewGrid(): void {
    this.rooms.forEach(room => {
      this.timeSlots.forEach(slot => {
        const key = `${room.id}-${slot.id}`;
        this.gridData[key] = this.filteredSessions.filter(session => 
          (session.roomId === room.id || session.roomName === room.libelle) &&
          session.timeSlotId === slot.id
        );
      });
    });
  }

  // ========================
  // FILTER METHODS
  // ========================
  applyFilters(): void {
    this.filteredSessions = this.sessions.filter(s => 
      (!this.selectedCategory || s.categoryName === this.selectedCategory) &&
      (!this.selectedDay || s.day === this.selectedDay) &&
      (!this.selectedTeacherId || s.teacherId === this.selectedTeacherId)
    );
    this.buildGridData();
  }

  resetFilters(): void {
    this.selectedCategory = "";
    this.selectedDay = "";
    this.selectedTeacherId = null;
    this.filteredSessions = [...this.sessions];
    this.buildGridData();
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === "day" ? "room" : "day";
    this.buildGridData();
  }

  private showSnackbar(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 3000 });
  }

  // -----------------------------------
  // GRADES-RELATED PROPERTIES AND METHODS
  // -----------------------------------
  /** Categories for grade selection */
  categories: Category[] = [];
  /** Levels for grade selection */
  levels: Level[] = [];
  /** Classes for grade selection */
  classes: Classe[] = [];
  /** Exam types for grade submission */
  examTypes: ExamType[] = [];
  /** Students for grade submission */
  students: Condidat[] = [];
  /** Selected category ID */
  selectedCategoryId: number | null = null;
  /** Selected level ID */
  selectedLevelId: number | null = null;
  /** Selected class ID */
  selectedClassId: number | null = null;
  /** Selected exam type ID */
  selectedExamTypeId: number | null = null;
  /** Data source for student grades table */
  studentDataSource = new MatTableDataSource<StudentData>();
  /** Loading state for grades data */
  loadingGrades = false;
  /** Saving state for grades submission */
  savingGrades = false;

  /**
   * Loads categories for grade selection.
   * @returns Observable of Category array
   */
  loadCategories$(): Observable<Category[]> {
    return this.http.get<Category[]>(`${this.apiUrl}/categories/active`).pipe(takeUntil(this.destroy$));
  }

  /**
   * Loads levels for a specific category.
   * @param categoryId The ID of the selected category
   */
  loadLevels(categoryId: number): void {
    if (!categoryId) {
      this.levels = [];
      this.classes = [];
      this.students = [];
      this.selectedLevelId = null;
      this.selectedClassId = null;
      this.studentDataSource.data = [];
      return;
    }

    this.selectedCategoryId = categoryId;
    this.levels = [];
    this.classes = [];
    this.students = [];
    this.selectedLevelId = null;
    this.selectedClassId = null;
    this.studentDataSource.data = [];

    this.loadingGrades = true;
    this.http
      .get<Level[]>(`${this.apiUrl}/levels/by-category/${categoryId}`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.levels = data;
          this.loadingGrades = false;
          if (data.length === 0) {
            this.showError('لا توجد مستويات لهذه الفئة');
          }
        },
        error: (err) => {
          console.error('Error loading levels:', err);
          this.showError('خطأ في تحميل المستويات');
          this.loadingGrades = false;
        },
      });
  }

  /**
   * Loads classes for a specific level.
   * @param levelId The ID of the selected level
   */
  loadClasses(levelId: number): void {
    if (!levelId) {
      this.classes = [];
      this.students = [];
      this.selectedClassId = null;
      this.studentDataSource.data = [];
      return;
    }

    this.selectedLevelId = levelId;
    this.classes = [];
    this.students = [];
    this.selectedClassId = null;
    this.studentDataSource.data = [];

    this.loadingGrades = true;
    this.http
      .get<Classe[]>(`${this.apiUrl}/class-management/level/${levelId}`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.classes = data;
          this.loadingGrades = false;
          if (data.length === 0) {
            this.showError('لا توجد صفوف لهذا المستوى');
          }
        },
        error: (err) => {
          console.error('Error loading classes:', err);
          this.showError('خطأ في تحميل الصفوف');
          this.loadingGrades = false;
        },
      });
  }

  /**
   * Loads exam types for a specific category.
   * @param categoryId The ID of the selected category
   */
  loadExamTypes(categoryId: number): void {
    if (!categoryId) {
      this.examTypes = [];
      this.selectedExamTypeId = null;
      return;
    }

    this.examTypes = [];
    this.selectedExamTypeId = null;

    this.loadingGrades = true;
    this.http
      .get<ExamType[]>(`${this.apiUrl}/exams/types/category/${categoryId}`, {
        headers: this.getHeaders(),
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.examTypes = data;
          this.loadingGrades = false;
          if (data.length === 0) {
            this.showError('لا توجد أنواع امتحانات لهذه الفئة');
          }
        },
        error: (err) => {
          console.error('Error loading exam types:', err);
          this.showError('خطأ في تحميل أنواع الامتحانات');
          this.loadingGrades = false;
        },
      });
  }

  /**
   * Loads student data for the selected class.
   */
  loadStudentData(): void {
    if (!this.selectedClassId || !this.selectedCategoryId || !this.selectedExamTypeId) {
      const missing = [];
      if (!this.selectedCategoryId) missing.push('الفئة');
      if (!this.selectedClassId) missing.push('الصف');
      if (!this.selectedExamTypeId) missing.push('نوع الامتحان');
      this.showError(`يرجى اختيار: ${missing.join(', ')}`);
      return;
    }

    this.loadingGrades = true;
    this.http
      .get<Condidat[]>(`${this.apiUrl}/class-management/${this.selectedClassId}/students`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (students) => {
          this.students = students;
          this.studentDataSource.data = students.map((student) => ({
            student,
            score: undefined,
          }));
          this.loadingGrades = false;
          if (students.length === 0) {
            this.showError('لا يوجد طلاب في هذا الصف');
          } else {
            this.showSuccess(`تم تحميل ${students.length} طالب`);
          }
        },
        error: (err) => {
          console.error('Error loading students:', err);
          this.showError('خطأ في تحميل بيانات الطلاب');
          this.loadingGrades = false;
        },
      });
  }

  /**
   * Validates a student's score to ensure it is between 0 and 100.
   * @param studentData The student data with score
   */
  validateScore(studentData: StudentData): void {
    if (studentData.score !== undefined && studentData.score !== null) {
      if (studentData.score < 0) {
        studentData.score = 0;
        this.showError('الدرجة لا يمكن أن تكون أقل من 0');
      } else if (studentData.score > 100) {
        studentData.score = 100;
        this.showError('الدرجة لا يمكن أن تكون أكثر من 100');
      }
    }
  }

  /**
   * Saves all student grades for the selected class and exam type.
   */
  saveAllGrades(): void {
    if (!this.selectedClassId || !this.selectedExamTypeId || !this.studentDataSource.data.length) {
      this.showError('يرجى تحميل بيانات الطلاب واختيار نوع الامتحان');
      return;
    }

    if (
      this.studentDataSource.data.some(
        (data) => data.score !== null && data.score !== undefined && (data.score < 0 || data.score > 100)
      )
    ) {
      this.showError('الدرجات يجب أن تكون بين 0 و 100');
      return;
    }

    this.savingGrades = true;
    this.http
      .get<{ academicYear: string }>(`${this.apiUrl}/academic-year/current`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const currentYear = response.academicYear;
          const bulkResultDTO = {
            classeId: this.selectedClassId,
            examTypeId: this.selectedExamTypeId,
            academicYear: currentYear,
            scores: this.studentDataSource.data
              .filter((data) => data.score !== null && data.score !== undefined)
              .map((data) => ({
                studentId: data.student.id,
                score: data.score,
              })),
          };

          this.http
            .post<{ recordedCount: number; skipped: string[]; errors: string[] }>(
              `${this.apiUrl}/exams/results/bulk`,
              bulkResultDTO,
              { headers: this.getHeaders().set('X-Recorded-By', this.user?.email || '') }
            )
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (response) => {
                this.showSuccess(`تم تسجيل ${response.recordedCount} درجات بنجاح`);
                this.savingGrades = false;
                if (response.skipped.length > 0) {
                  this.showError(`تم تخطي بعض الدرجات: ${response.skipped.join(', ')}`);
                }
                if (response.errors.length > 0) {
                  this.showError(`أخطاء: ${response.errors.join(', ')}`);
                }
                this.loadStudentData();
              },
              error: (err) => {
                console.error('Error saving grades:', err);
                this.showError('خطأ في تسجيل الدرجات');
                this.savingGrades = false;
              },
            });
        },
        error: (err) => {
          console.error('Error fetching academic year:', err);
          this.showError('خطأ في جلب السنة الدراسية الحالية');
          this.savingGrades = false;
        },
      });
  }

  /**
   * Submits draft exam results for the selected class and exam type.
   */
  submitExamResults(): void {
    if (!this.selectedClassId || !this.selectedExamTypeId) {
      this.showError('يرجى اختيار الصف ونوع الامتحان');
      return;
    }

    this.loadingGrades = true;
    this.http
      .get<{ academicYear: string }>(`${this.apiUrl}/academic-year/current`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const currentYear = response.academicYear;
          this.http
            .get<ExamResult[]>(
              `${this.apiUrl}/exams/results/class/${this.selectedClassId}?examTypeId=${this.selectedExamTypeId}&academicYear=${currentYear}`,
              { headers: this.getHeaders() }
            )
            .pipe(takeUntil(this.destroy$))
            .subscribe({
              next: (results) => {
                const draftResultIds = results.filter((result) => result.status === 'DRAFT').map((result) => result.id);
                if (draftResultIds.length === 0) {
                  this.showError('لا توجد نتائج مسودة لتقديمها');
                  this.loadingGrades = false;
                  return;
                }

                this.http
                  .post<void>(`${this.apiUrl}/exams/results/submit`, draftResultIds, {
                    headers: this.getHeaders().set('X-Submitted-By', this.user?.email || 'agent'),
                  })
                  .pipe(takeUntil(this.destroy$))
                  .subscribe({
                    next: () => {
                      this.showSuccess('تم تقديم نتائج الامتحان بنجاح');
                      this.resetGradeForm();
                      this.loadingGrades = false;
                    },
                    error: (err) => {
                      console.error('Error submitting exam results:', err);
                      const errorMessage = err.error?.message || 'خطأ في تقديم نتائج الامتحان';
                      this.showError(errorMessage);
                      this.loadingGrades = false;
                    },
                  });
              },
              error: (err) => {
                console.error('Error fetching draft results:', err);
                const errorMessage = err.error?.message || 'خطأ في جلب نتائج المسودة';
                this.showError(errorMessage);
                this.loadingGrades = false;
              },
            });
        },
        error: (err) => {
          console.error('Error fetching academic year:', err);
          this.showError('خطأ في جلب السنة الدراسية الحالية');
          this.loadingGrades = false;
        },
      });
  }

  /**
   * Resets the grade form and related properties.
   */
  resetGradeForm(): void {
    this.selectedCategoryId = null;
    this.selectedLevelId = null;
    this.selectedClassId = null;
    this.selectedExamTypeId = null;
    this.levels = [];
    this.classes = [];
    this.examTypes = [];
    this.students = [];
    this.studentDataSource.data = [];
  }

  /**
   * Checks if the students table can be displayed.
   * @returns True if all required selections are made and data is available
   */
  canShowStudentsTable(): boolean {
    return !!(
      this.selectedCategoryId &&
      this.selectedLevelId &&
      this.selectedClassId &&
      this.selectedExamTypeId &&
      this.studentDataSource.data.length > 0
    );
  }

  // -----------------------------------
  // PROFILE-RELATED PROPERTIES AND METHODS
  // -----------------------------------
  /** Indicates if the profile is being edited */
  isEditingProfile = false;
  /** Form group for profile data */
  profileForm: FormGroup;
  /** Form group for password change */
  passwordForm: FormGroup;
  /** Updating state for profile */
  updatingProfile = false;
  /** Changing state for password */
  changingPassword = false;
  /** Edited user data */
  editedUser: User = {
    id: 0,
    username: null,
    email: null,
    prenom: null,
    nom: null,
    telephone: null,
    adresse: null,
    dateNaissance: null,
    cin: null,
    position: null,
    role: 'AGENT',
    active: true,
  };
  /** Active tab index */
  activeTab = 0;
  /** Active sub-tab index for account settings */
  accountSubTab = 0;

  /**
   * Processes user data and updates the profile form.
   * @param userData The user data to process
   */
 processUserData(userData: any): void {
  if (!userData) return;

  // Extract the nested user object if it exists
  const rawUser = userData.user || userData;

  this.user = {
    id: rawUser.id || 0,
    username: rawUser.username || null,
    email: rawUser.email || null,
    prenom: rawUser.prenom || null,
    nom: rawUser.nom || null,
    telephone: rawUser.telephone || null,
    adresse: rawUser.adresse || null,
    dateNaissance: this.formatDate(rawUser.dateNaissance),
    cin: rawUser.cin || null,
    position: rawUser.position || null,
    role: rawUser.role || 'AGENT',
    active: rawUser.active !== false,
  };

  console.log('Processed user:', this.user); // For debugging

  this.profileForm.patchValue({
    username: this.user.username || '',
    email: this.user.email || '',
    prenom: this.user.prenom || '',
    nom: this.user.nom || '',
    telephone: this.user.telephone || '',
    dateNaissance: this.formatDate(this.user.dateNaissance),
    cin: this.user.cin || '',
    position: this.user.position || '',
  });
}

  /**
   * Starts editing the user profile.
   */
  startEditingProfile(): void {
    this.isEditingProfile = true;
    this.profileForm.patchValue(this.user!);
  }

  /**
   * Cancels profile editing and resets the form.
   */
  cancelEditingProfile(): void {
    this.isEditingProfile = false;
    this.profileForm.reset(this.user!);
  }

  /**
   * Saves the updated profile data.
   */
  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.showError('يرجى تصحيح الأخطاء في النموذج');
      return;
    }

    this.updatingProfile = true;
    const profileData: ProfileUpdateData = this.profileForm.value;

    this.http
      .put<User>(`${this.apiUrl}/profile`, profileData, { headers: this.getHeaders() })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedUser) => {
          this.user = updatedUser;
          this.profileForm.reset(updatedUser);
          this.isEditingProfile = false;
          this.updatingProfile = false;
          this.showSuccess('تم تحديث الملف الشخصي بنجاح');
        },
        error: (err) => {
          console.error('Profile update error:', err);
          this.showError(this.getErrorMessage(err));
          this.updatingProfile = false;
        },
      });
  }

  /**
   * Changes the user's password.
   */
  changePassword(): void {
    if (this.passwordForm.invalid) {
      this.showError('يرجى تصحيح الأخطاء في النموذج');
      return;
    }

    this.changingPassword = true;
    const { currentPassword, newPassword } = this.passwordForm.value;
    this.http
      .put<{ message: string }>(
        `${this.apiUrl}/profile/change-password`,
        { currentPassword, newPassword },
        { headers: this.getHeaders() }
      )
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          this.showSuccess(response.message || 'تم تغيير كلمة المرور بنجاح');
          this.passwordForm.reset();
          this.changingPassword = false;
        },
        error: (err) => {
          console.error('Error changing password:', err);
          this.showError(this.getErrorMessage(err));
          this.changingPassword = false;
        },
      });
  }

  /**
   * Resets the password form.
   */
  resetPasswordForm(): void {
    this.passwordForm.reset();
  }

  /**
   * Validates that the new password and confirm password match.
   * @param form The password form group
   * @returns Validation result
   */
  private mustMatchValidator(form: FormGroup) {
    const newPassword = form.get('newPassword')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return newPassword === confirmPassword ? null : { mustMatch: true };
  }

  // -----------------------------------
  // EMAIL-RELATED PROPERTIES AND METHODS
  // -----------------------------------
  /** Email form data */
  emailForm = {
    recipientType: 'all' as 'all' | 'teachers' | 'class',
    selectedClassId: null as number | null,
    emailType: 'custom' as 'custom' | 'event' | 'exam',
    subject: '',
    message: '',
    eventDate: '',
    examDate: '',
    examType: '',
  };
  /** List of email recipients */
  emailRecipients: any[] = [];
  /** Loading state for recipients */
  loadingRecipients = false;
  /** Error message for recipient loading */
  recipientLoadError: string | null = null;
  /** Sending state for email */
  sendingEmail = false;

  /**
   * Handles changes to the recipient type and loads appropriate recipients.
   */
  onRecipientTypeChange(): void {
    this.emailRecipients = [];
    if (this.emailForm.recipientType === 'class') {
      this.loadCategories();
      this.emailForm.selectedClassId = null;
    } else {
      this.loadRecipients();
    }
  }

  /**
   * Loads categories for email recipient selection.
   */
  loadCategories(): void {
    this.http
      .get<Category[]>(`${this.apiUrl}/categories/active`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (categories) => {
          this.categories = categories;
          if (categories.length > 0) {
            this.selectedCategoryId = categories[0].id;
            this.loadLevels(this.selectedCategoryId);
          }
        },
        error: (err) => {
          console.error('Error loading categories:', err);
          this.showError('خطأ في تحميل الفئات');
        },
      });
  }

  /**
   * Loads recipients based on the selected recipient type.
   */
  loadRecipients(): void {
    this.loadingRecipients = true;
    this.emailRecipients = [];
    let endpoint = '';
    switch (this.emailForm.recipientType) {
      case 'all':
        endpoint = `${this.apiUrl}/email/recipients/all`;
        break;
      case 'teachers':
        endpoint = `${this.apiUrl}/email/recipients/teachers`;
        break;
      case 'class':
        if (this.emailForm.selectedClassId) {
          endpoint = `${this.apiUrl}/email/recipients/class/${this.emailForm.selectedClassId}`;
        } else {
          this.loadingRecipients = false;
          return;
        }
        break;
    }

    if (!endpoint) {
      this.loadingRecipients = false;
      return;
    }

    this.http
      .get<any[]>(endpoint, { headers: this.getHeaders() })
      .pipe(
        takeUntil(this.destroy$),
        catchError((err) => {
          if (err.status === 500 && this.emailForm.recipientType === 'class') {
            return this.loadClassRecipientsAlternative(this.emailForm.selectedClassId!);
          }
          return of([]);
        })
      )
      .subscribe({
        next: (recipients) => {
          this.emailRecipients = recipients || [];
          this.loadingRecipients = false;
          if (this.emailRecipients.length === 0 && this.emailForm.recipientType === 'all') {
            this.showWarning(
              'لا يوجد مستخدمون نشطون ببريد إلكتروني صالح، سيتم إرسال البريد إلى جميع المستخدمين عند الإرسال'
            );
          } else if (this.emailRecipients.length === 0) {
            this.showWarning(`لم يتم العثور على مستقبلين لـ ${this.getRecipientTypeLabel()}`);
          }
        },
        error: (err) => {
          console.error('Error loading recipients:', err);
          this.showError(
            `خطأ في تحميل قائمة المستقبلين: ${err.status === 500 ? 'خطأ في الخادم' : err.message || 'خطأ غير معروف'}`
          );
          this.loadingRecipients = false;
          if (this.emailForm.recipientType === 'all') {
            this.emailRecipients = [{ id: 0, name: 'جميع المستخدمين' }];
          }
        },
      });
  }

  /**
   * Alternative method to load class recipients if the primary endpoint fails.
   * @param classId The ID of the selected class
   * @returns Observable of recipient array
   */
  loadClassRecipientsAlternative(classId: number): Observable<any[]> {
    return this.http
      .get<any[]>(`${this.apiUrl}/students/class/${classId}`, { headers: this.getHeaders() })
      .pipe(
        map((students) =>
          students.map((student) => ({
            id: student.id,
            name: student.fullName || `${student.firstName} ${student.lastName}`,
            email: student.email,
          }))
        ),
        catchError((err) => {
          console.error('Alternative method also failed:', err);
          return of([]);
        })
      );
  }

  /**
   * Handles class selection change for email recipients.
   */
  onClassSelectionChange(): void {
    if (this.emailForm.recipientType === 'class' && this.emailForm.selectedClassId) {
      this.loadRecipients();
    }
  }

  /**
   * Generates email content based on the email type.
   * @returns Object containing subject and message
   */
  generateEmailContent(): { subject: string; message: string } {
    let subject = '';
    let message = '';

    switch (this.emailForm.emailType) {
      case 'event':
        subject = `إشعار بحدث مهم - ${this.emailForm.eventDate}`;
        message = `السلام عليكم ورحمة الله وبركاته،

نود إعلامكم بحدث مهم سيقام في تاريخ: ${this.emailForm.eventDate}

${this.emailForm.message}

نرجو منكم الحضور في الوقت المحدد.

مع أطيب التحيات،
إدارة جمعية اقرأ`;
        break;

      case 'exam':
        subject = `إشعار بموعد امتحان - ${this.emailForm.examType}`;
        message = `السلام عليكم ورحمة الله وبركاته،

نود إعلامكم بموعد امتحان ${this.emailForm.examType}
التاريخ: ${this.emailForm.examDate}

${this.emailForm.message}

نرجو منكم الاستعداد الجيد والحضور في الوقت المحدد.

مع أطيب التحيات،
إدارة جمعية اقرأ`;
        break;

      case 'custom':
        subject = this.emailForm.subject;
        message = this.emailForm.message;
        break;
    }

    return { subject, message };
  }

  /**
   * Sends email to all users.
   */
  sendEmailToAllUsers(): void {
    if (!this.validateEmailForm(true)) return;

    this.sendingEmail = true;
    const { subject, message } = this.generateEmailContent();
    const emailData = {
      subject,
      message,
      sendToAll: true,
    };

    this.http
      .post(`${this.apiUrl}/email/send-all`, emailData, { headers: this.getHeaders() })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.showSuccess(
            `تم إرسال البريد الإلكتروني بنجاح إلى جميع المستخدمين (${response.sentCount || 'عدد غير محدد'} مستقبل)`
          );
          this.resetEmailForm();
          this.sendingEmail = false;
        },
        error: (err) => {
          console.error('Error sending email to all users:', err);
          this.showError('خطأ في إرسال البريد الإلكتروني');
          this.sendingEmail = false;
        },
      });
  }

  /**
   * Sends email to selected recipients.
   */
  sendEmail(): void {
    if (this.emailForm.recipientType === 'all') {
      this.sendEmailToAllUsers();
      return;
    }
    if (!this.validateEmailForm()) return;
    if (this.emailRecipients.length === 0) {
      this.showError('لا يوجد مستقبلين محددين');
      this.sendingEmail = false;
      return;
    }

    this.sendingEmail = true;
    const { subject, message } = this.generateEmailContent();
    const emailData = {
      subject,
      message,
      recipients: this.emailRecipients.map((r) => r.id),
    };

    this.http
      .post(`${this.apiUrl}/email/send`, emailData, { headers: this.getHeaders() })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.showSuccess(
            `تم إرسال البريد الإلكتروني بنجاح إلى ${response.sentCount || this.emailRecipients.length} مستقبل`
          );
          this.resetEmailForm();
          this.sendingEmail = false;
        },
        error: (err) => {
          console.error('Error sending email:', err);
          this.showError('خطأ في إرسال البريد الإلكتروني');
          this.sendingEmail = false;
        },
      });
  }

  /**
   * Validates the email form.
   * @param isAllUsers Whether the email is for all users
   * @returns True if the form is valid
   */
  validateEmailForm(isAllUsers: boolean = false): boolean {
    if (!isAllUsers && this.emailForm.recipientType !== 'all' && this.emailRecipients.length === 0) {
      this.showError('يرجى اختيار المستلمين');
      return false;
    }
    if (this.emailForm.emailType === 'custom' && !this.emailForm.subject.trim()) {
      this.showError('يرجى إدخال موضوع البريد الإلكتروني');
      return false;
    }
    if (!this.emailForm.message.trim()) {
      this.showError('يرجى إدخال محتوى البريد الإلكتروني');
      return false;
    }
    if (this.emailForm.emailType === 'event' && !this.emailForm.eventDate) {
      this.showError('يرجى اختيار تاريخ الحدث');
      return false;
    }
    if (this.emailForm.emailType === 'exam' && (!this.emailForm.examDate || !this.emailForm.examType)) {
      this.showError('يرجى إدخال تاريخ ونوع الامتحان');
      return false;
    }
    return true;
  }

  /**
   * Resets the email form.
   */
  resetEmailForm(): void {
    this.emailForm = {
      recipientType: 'all',
      selectedClassId: null,
      emailType: 'custom',
      subject: '',
      message: '',
      eventDate: '',
      examDate: '',
      examType: '',
    };
    this.emailRecipients = [];
  }

  /**
   * Gets the label for the recipient type.
   * @returns The recipient type label in Arabic
   */
  getRecipientTypeLabel(): string {
    switch (this.emailForm.recipientType) {
      case 'all':
        return 'جميع المستخدمين';
      case 'teachers':
        return 'المعلمين';
      case 'class':
        const selectedClass = this.classes.find((c) => c.id === this.emailForm.selectedClassId);
        return selectedClass ? `صف ${selectedClass.libelle}` : 'الصف المحدد';
      default:
        return 'المستقبلين المحددين';
    }
  }

  /**
   * Retries loading recipients after an error.
   */
  retryLoadRecipients(): void {
    this.recipientLoadError = null;
    this.loadRecipients();
  }

  // -----------------------------------
  // INITIALIZATION AND LIFECYCLE METHODS
  // -----------------------------------
  /**
   * Initializes the component by loading initial data if the user is an agent.
   */
  ngOnInit(): void {
    const user = this.authService.currentUserValue;
    if (user && user.role?.toUpperCase() === 'AGENT') {
      this.loadInitialData();
    } else {
      this.router.navigate(['/auth/login']);
    }
     this.loadCurrentYearPublishedTimetable();

  }

  /**
   * Cleans up subscriptions when the component is destroyed.
   */
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Loads initial data including user data, timetable, and related resources.
   */
private loadInitialData(): void {
  this.isLoading = true;
  
  // 1. Try to load timetable + all dependent data
  this.academicYearService.getCurrentAcademicYear().pipe(
    switchMap(year => this.timetableService.getTimetablesByYear(year)),
    map(timetables => {
      const timetable = timetables.find(t => t.status === TimetableStatus.PUBLISHED);
      if (!timetable) throw new Error('No published timetable');
      return timetable;
    }),
    switchMap(timetable => {
      this.timetable = timetable;
      this.timetableId = timetable.id;
      
      return forkJoin({
  userData: this.agentService.getAgentData().pipe(
      catchError(err => {
        console.error('Error loading user:', err);
        return of({ user: {} }); // Return empty user object on error
      })
    ),     
       teachers: this.timetableService.getTeachers(),
        rooms: this.timetableService.getRooms(),
        days: this.dayService.getAllDays(),
        timeSlots: this.timeSlotService.getAllTimeSlots(),
        sessions: this.timetableService.getFullTimetable(timetable.id),
        categories: this.loadCategories$()
      });
    }),
    // 2. Fallback to non-timetable data if timetable loading fails
    catchError(() => this.loadFallbackData()),
    finalize(() => this.isLoading = false)
  ).subscribe({
    next: data => this.processLoadedData(data),
    error: err => {
      console.error('Final fallback failed:', err);
      this.showError('فشل تحميل البيانات الأساسية');
    }
  });
}

/** Fallback when timetable data isn't available */
private loadFallbackData(): Observable<any> {
  return forkJoin({
    userData: this.agentService.getAgentData(),
    teachers: this.timetableService.getTeachers(),
    rooms: this.timetableService.getRooms(),
    days: this.dayService.getAllDays(),
    timeSlots: this.timeSlotService.getAllTimeSlots(),
    categories: this.loadCategories$(),
    sessions: of([]) // Empty sessions array for consistency
  });
}

/** Processes data from either successful load or fallback */
private processLoadedData(data: {
  userData: any,
  teachers: Teacher[],
  rooms: Room[],
  days: string[],
  timeSlots: TimeSlot[],
  sessions: ClassSession[] | Session[],
  categories: any
}): void {
  // Process user/profile data
  this.processUserData(data.userData);
  
  // Set core data
  this.teachers = data.teachers;
  this.rooms = data.rooms;
  this.days = data.days;
  this.timeSlots = data.timeSlots;
  this.categories = data.categories;

  // Only process sessions if they exist
  if (data.sessions?.length > 0) {
    this.sessions = this.convertToSessionFormat(data.sessions as ClassSession[], data.rooms, data.teachers);
    this.filteredSessions = [...this.sessions];
    this.buildGridData();
  }
}

  /**
   * Formats a date string to YYYY-MM-DD.
   * @param dateString The date string to format
   * @returns Formatted date string
   */
  formatDate(dateString: string | null): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toISOString().split('T')[0];
    } catch (e) {
      console.error('Error formatting date:', e);
      return dateString || '';
    }
  }

  /**
   * Gets HTTP headers with authorization token.
   * @returns HttpHeaders object
   */
  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('token')}`,
    });
  }

  /**
   * Converts day to Arabic name.
   * @param day The day in English
   * @returns The day in Arabic
   */

  /**
   * Gets the Arabic name for a day.
   * @param day The day in English
   * @returns The day in Arabic
   */


  /**
   * Formats a time string to HH:mm.
   * @param time The time string
   * @returns Formatted time string
   */
  formatTime(time: string): string {
    if (!time) return '';
    return time.substring(0, 5);
  }

  /**
   * Displays an error message using MatSnackBar.
   * @param message The error message to display
   */
  private showError(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 5000,
      panelClass: ['error-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  /**
   * Displays a success message using MatSnackBar.
   * @param message The success message to display
   */
  private showSuccess(message: string): void {
    this.snackBar.open(message, 'تم', {
      duration: 3000,
      panelClass: ['success-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  /**
   * Displays a warning message using MatSnackBar.
   * @param message The warning message to display
   */
  private showWarning(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 5000,
      panelClass: ['warning-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
    });
  }

  /**
   * Handles HTTP errors and returns a user-friendly message.
   * @param err The error object
   * @returns The error message
   */
  private getErrorMessage(err: any): string {
    if (err.error?.message) {
      switch (err.error.message) {
        case 'Email is already in use':
          return 'البريد الإلكتروني مستخدم بالفعل';
        case 'Username is already in use':
          return 'اسم المستخدم مستخدم بالفعل';
        case 'Invalid date format for dateNaissance':
          return 'صيغة تاريخ الميلاد غير صالحة';
        case 'Current password is incorrect':
          return 'كلمة المرور الحالية غير صحيحة';
        default:
          return err.error.message;
      }
    }
    return 'فشل في تنفيذ العملية';
  }

  /**
   * Handles general errors for display.
   * @param error The error object
   * @returns The error message
   */
  private handleError(error: any): string {
    if (error.error instanceof ErrorEvent) {
      return `Error: ${error.error.message}`;
    } else {
      if (error.status === 0) {
        return 'Unable to connect to server. Please check your connection.';
      }
      return error.error?.message || error.message || 'An unknown error occurred';
    }
  }

  // -----------------------------------
  // TRACK-BY METHODS FOR PERFORMANCE
  // -----------------------------------
  /**
   * Tracks time slots by ID for Angular's *ngFor.
   */
  trackByTimeSlotId(index: number, timeSlot: TimeSlot): number {
    return timeSlot.id || index;
  }

  /**
   * Tracks days by English name for Angular's *ngFor.
   */
  trackByDay(index: number, day: any): string {
    return day.english;
  }

  /**
   * Tracks categories by ID for Angular's *ngFor.
   */
  trackByCategoryId(index: number, category: Category): number {
    return category.id;
  }

  /**
   * Tracks levels by ID for Angular's *ngFor.
   */
  trackByLevelId(index: number, level: Level): number {
    return level.id;
  }

  /**
   * Tracks classes by ID for Angular's *ngFor.
   */
  trackByClassId(index: number, classe: Classe): number {
    return classe.id;
  }

  /**
   * Tracks exam types by ID for Angular's *ngFor.
   */
  trackByExamTypeId(index: number, examType: ExamType): number {
    return examType.id;
  }

  /**
   * Tracks students by ID for Angular's *ngFor.
   */
  trackByStudentId(index: number, studentData: StudentData): number {
    return studentData.student.id;
  }

  /**
   * Tracks recipients by ID for Angular's *ngFor.
   */
  trackByRecipientId(index: number, recipient: any): number {
    return recipient.id;
  }

  // -----------------------------------
  // AUTHENTICATION METHODS
  // -----------------------------------
  /**
   * Logs out the user and redirects to the login page.
   */
  logout(): void {
    this.agentService.logout().subscribe({
      next: () => {
        this.router.navigate(['/auth/login']);
      },
      error: (err) => {
        console.error('Logout failed:', err);
        this.router.navigate(['/auth/login']);
      },
    });
  }
}