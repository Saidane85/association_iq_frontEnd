import { Component, ViewChild, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { FormControl } from '@angular/forms';
import { debounceTime, distinctUntilChanged, startWith } from 'rxjs/operators';
import { combineLatest } from 'rxjs';
import { AcademicYearService } from 'src/app/core/services/academic-year.service';
import { ClassManagementService, StudentInClass, ClassWithStudents, TransferType } from 'src/app/core/services/class-management.service';
import { TimetableService } from 'src/app/core/services/timetable.service';
import { CreateClassDialogComponent } from '../admin-class-form/create-class-dialog.component';
import { TransferStudentDialogComponent } from '../admin-student-transfer/transfer-student-dialog.component';
@Component({
  selector: 'app-class-student-management',
  template: `
    <div class="class-management-container">
      <div class="header-section">
        <div class="title-section">
          <h2>
            <mat-icon>school</mat-icon>
            إدارة الفصول والطلاب - {{currentAcademicYear}}
          </h2>
          <div class="stats-chips">
            <mat-chip-set>
              <mat-chip>
                <mat-icon>class</mat-icon>
                {{totalClasses}} فصل
              </mat-chip>
              <mat-chip>
                <mat-icon>people</mat-icon>
                {{totalStudents}} طالب
              </mat-chip>
              <mat-chip [color]="isTimetableAllowed ? 'primary' : 'warn'">
                <mat-icon>{{isTimetableAllowed ? 'check_circle' : 'block'}}</mat-icon>
                {{isTimetableAllowed ? 'يمكن النقل' : 'النقل محظور'}}
              </mat-chip>
            </mat-chip-set>
          </div>
        </div>
        <div class="action-buttons">
          <button 
            mat-raised-button 
            color="primary" 
            [disabled]="!isTimetableAllowed"
            (click)="openCreateClassDialog()"
            aria-label="إنشاء فصل جديد">
            <mat-icon>add</mat-icon>
            إنشاء فصل جديد
          </button>
        </div>
      </div>
      <mat-card class="filters-card">
        <mat-card-content>
          <div class="filters-grid">
            <mat-form-field appearance="outline">
              <mat-label>البحث</mat-label>
              <input matInput [formControl]="searchControl" placeholder="ابحث عن طالب أو فصل..." aria-label="بحث عن طالب أو فصل">
              <mat-icon matSuffix>search</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>الفئة</mat-label>
              <mat-select [formControl]="categoryControl" aria-label="اختر الفئة">
                <mat-option value="">جميع الفئات</mat-option>
                <mat-option *ngFor="let category of categories" [value]="category.id">
                  {{category.name}}
                </mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>المستوى</mat-label>
              <mat-select [formControl]="levelControl" aria-label="اختر المستوى">
                <mat-option value="">جميع المستويات</mat-option>
                <mat-option *ngFor="let level of filteredLevels" [value]="level.id">
                  {{level.name}} (المستوى {{level.order}})
                </mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>الجنس</mat-label>
              <mat-select [formControl]="genderControl" aria-label="اختر الجنس">
                <mat-option value="">الكل</mat-option>
                <mat-option value="HOMME">رجال</mat-option>
                <mat-option value="FEMME">نساء</mat-option>
                <mat-option value="MIXED">مختلط</mat-option>
              </mat-select>
            </mat-form-field>
            <button mat-stroked-button (click)="clearFilters()" aria-label="مسح الفلاتر">
              <mat-icon>clear</mat-icon>
              مسح الفلاتر
            </button>
          </div>
        </mat-card-content>
      </mat-card>
      <mat-card class="table-card">
        <mat-card-content>
          <div class="table-header">
            <h3>قائمة الطلاب والفصول</h3>
            <div class="table-actions">
              <mat-form-field appearance="outline" class="view-toggle">
                <mat-label>العرض</mat-label>
                <mat-select [(value)]="viewMode" aria-label="اختر نوع العرض">
                  <mat-option value="students">عرض الطلاب</mat-option>
                  <mat-option value="classes">عرض الفصول</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </div>
          <div *ngIf="viewMode === 'students'" class="table-container">
            <table mat-table [dataSource]="studentsDataSource" matSort class="students-table" role="grid">
              <ng-container matColumnDef="studentName">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>الطالب</th>
                <td mat-cell *matCellDef="let student">
                  <div class="student-info">
                    <div class="name">{{student.nom}} {{student.prenom}}</div>
                    <div class="details">
                      <mat-chip-set>
                        <mat-chip [color]="student.genre === 'HOMME' ? 'primary' : 'accent'">
                          {{getGenreLabel(student.genre)}}
                        </mat-chip>
                        <mat-chip [color]="student.isAdult ? 'warn' : 'primary'">
                          {{student.isAdult ? 'بالغ' : 'قاصر'}} ({{student.age}} سنة)
                        </mat-chip>
                      </mat-chip-set>
                    </div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="classInfo">
                <th mat-header-cell *matHeaderCellDef>معلومات الفصل</th>
                <td mat-cell *matCellDef="let student">
                  <div class="class-info">
                    <div class="class-name">{{student.className}}</div>
                    <div class="level-info">
                      {{student.levelName}} - {{student.categoryName}}
                      <mat-chip size="small">المستوى {{student.levelOrder}}</mat-chip>
                    </div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="contact">
                <th mat-header-cell *matHeaderCellDef>التواصل</th>
                <td mat-cell *matCellDef="let student">
                  <div class="contact-info">
                    <div *ngIf="student.phone">
                      <mat-icon>phone</mat-icon>
                      {{student.phone}}
                    </div>
                    <div *ngIf="student.email">
                      <mat-icon>email</mat-icon>
                      {{student.email}}
                    </div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="actions">
                <th mat-header-cell *matHeaderCellDef>الإجراءات</th>
                <td mat-cell *matCellDef="let student">
                  <div class="action-buttons">
                    <button 
                      mat-icon-button 
                      [disabled]="!isTimetableAllowed"
                      (click)="openTransferDialog(student, TransferType.WITHIN_LEVEL)"
                      matTooltip="نقل داخل المستوى"
                      aria-label="نقل الطالب داخل المستوى">
                      <mat-icon>swap_horiz</mat-icon>
                    </button>
                    <button 
                      mat-icon-button 
                      [disabled]="!isTimetableAllowed || !canElevate(student)"
                      (click)="openTransferDialog(student, TransferType.ELEVATE)"
                      matTooltip="ترقية لمستوى أعلى"
                      aria-label="ترقية الطالب لمستوى أعلى">
                      <mat-icon>trending_up</mat-icon>
                    </button>
                  
                  </div>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="studentsDisplayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: studentsDisplayedColumns;"></tr>
            </table>
            <mat-paginator 
              [pageSizeOptions]="[10, 25, 50, 100]" 
              showFirstLastButtons
              aria-label="اختر صفحة">
            </mat-paginator>
          </div>
          <div *ngIf="viewMode === 'classes'" class="table-container">
            <table mat-table [dataSource]="classesDataSource" matSort class="classes-table" role="grid">
              <ng-container matColumnDef="className">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>الفصل</th>
                <td mat-cell *matCellDef="let classData">
                  <div class="class-info">
                    <div class="name">{{classData.className}}</div>
                    <div class="genre" *ngIf="classData.genre">
                      <mat-chip [color]="getGenreColor(classData.genre)">
                        {{getGenreLabel(classData.genre)}}
                      </mat-chip>
                    </div>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="levelInfo">
                <th mat-header-cell *matHeaderCellDef>المستوى والفئة</th>
                <td mat-cell *matCellDef="let classData">
                  <div class="level-info">
                    <div>{{classData.levelName}}</div>
                    <div class="category">{{classData.categoryName}}</div>
                    <mat-chip size="small">المستوى {{classData.levelOrder}}</mat-chip>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="studentCount">
                <th mat-header-cell *matHeaderCellDef mat-sort-header>عدد الطلاب</th>
                <td mat-cell *matCellDef="let classData">
                  <div class="student-count">
                    <mat-chip [color]="classData.studentCount > 0 ? 'primary' : 'basic'">
                      {{classData.studentCount}} طالب
                    </mat-chip>
                  </div>
                </td>
              </ng-container>
              <ng-container matColumnDef="classActions">
                <th mat-header-cell *matHeaderCellDef>الإجراءات</th>
                <td mat-cell *matCellDef="let classData">
                  <div class="action-buttons">
                    <button 
                      mat-icon-button 
                      (click)="viewClassStudents(classData)"
                      matTooltip="عرض طلاب الفصل"
                      aria-label="عرض طلاب الفصل">
                      <mat-icon>people</mat-icon>
                    </button>
                    <button 
                      mat-icon-button 
                      [disabled]="!isTimetableAllowed"
                      (click)="bulkTransferFromClass(classData)"
                      matTooltip="نقل جماعي"
                      aria-label="نقل جماعي لطلاب الفصل">
                      <mat-icon>group_work</mat-icon>
                    </button>
                  </div>
                </td>
              </ng-container>
              <tr mat-header-row *matHeaderRowDef="classesDisplayedColumns"></tr>
              <tr mat-row *matRowDef="let row; columns: classesDisplayedColumns;"></tr>
            </table>
            <mat-paginator 
              [pageSizeOptions]="[10, 25, 50]" 
              showFirstLastButtons
              aria-label="اختر صفحة">
            </mat-paginator>
          </div>
        </mat-card-content>
      </mat-card>
    </div>
  `,
  styles: [`
    .class-management-container {
      padding: 20px;
      max-width: 1400px;
      margin: 0 auto;
    }
    .header-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 20px;
      gap: 20px;
    }
    .title-section h2 {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 0 0 10px 0;
      color: #333;
    }
    .stats-chips {
      margin-top: 10px;
    }
    .stats-chips mat-chip {
      margin-right: 8px;
    }
    .stats-chips mat-chip mat-icon {
      margin-left: 5px;
    }
    .action-buttons {
      display: flex;
      gap: 10px;
    }
    .filters-card {
      margin-bottom: 20px;
    }
    .filters-grid {
      display: grid;
      grid-template-columns: 2fr 1fr 1fr 1fr auto;
      gap: 15px;
      align-items: center;
    }
    .table-card {
      margin-bottom: 20px;
    }
    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 15px;
    }
    .table-header h3 {
      margin: 0;
    }
    .view-toggle {
      width: 150px;
    }
    .table-container {
      overflow-x: auto;
    }
    .students-table, .classes-table {
      width: 100%;
      margin-bottom: 20px;
    }
    .student-info .name {
      font-weight: 500;
      margin-bottom: 5px;
    }
    .student-info .details mat-chip {
      margin-right: 5px;
    }
    .class-info .class-name {
      font-weight: 500;
      margin-bottom: 5px;
    }
    .class-info .level-info {
      font-size: 0.9em;
      color: #666;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .contact-info div {
      display: flex;
      align-items: center;
      gap: 5px;
      margin-bottom: 3px;
      font-size: 0.9em;
    }
    .contact-info mat-icon {
      font-size: 16px;
      width: 16px;
      height: 16px;
    }
    .action-buttons {
      display: flex;
      gap: 5px;
    }
    .level-info {
      text-align: center;
    }
    .level-info .category {
      font-size: 0.9em;
      color: #666;
      margin-bottom: 5px;
    }
    .student-count {
      text-align: center;
    }
    @media (max-width: 768px) {
      .header-section {
        flex-direction: column;
        align-items: stretch;
      }
      .filters-grid {
        grid-template-columns: 1fr;
        gap: 10px;
      }
      .table-header {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
      }
      .action-buttons {
        flex-wrap: wrap;
      }
    }
  `]
})
export class ClassStudentManagementComponent implements OnInit {
  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;
  TransferType = TransferType;
  studentsDataSource = new MatTableDataSource<StudentInClass>();
  classesDataSource = new MatTableDataSource<ClassWithStudents>();
  studentsDisplayedColumns = ['studentName', 'classInfo', 'contact', 'actions'];
  classesDisplayedColumns = ['className', 'levelInfo', 'studentCount', 'classActions'];

  searchControl = new FormControl('');
  categoryControl = new FormControl('');
  levelControl = new FormControl('');
  genderControl = new FormControl('');

  currentAcademicYear = '';
  isTimetableAllowed = false;
  totalClasses = 0;
  totalStudents = 0;
  viewMode: 'students' | 'classes' = 'students';

  categories: any[] = [];
  levels: any[] = [];
  filteredLevels: any[] = [];

  allStudents: StudentInClass[] = [];
  allClasses: ClassWithStudents[] = [];


  constructor(
    private academicYearService: AcademicYearService,
    private classManagementService: ClassManagementService,
    private timetableService: TimetableService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.initializeComponent();
    this.setupFilters();
  }

  private initializeComponent(): void {
    this.academicYearService.getCurrentAcademicYear().subscribe({
      next: (year) => {
        this.currentAcademicYear = year;
        this.checkTimetableStatus();
        this.loadData();
      },
      error: () => this.showError('خطأ في تحميل العام الدراسي')
    });
  }

  private setupFilters(): void {
    combineLatest([
      this.searchControl.valueChanges.pipe(startWith(''), debounceTime(300), distinctUntilChanged()),
      this.categoryControl.valueChanges.pipe(startWith('')),
      this.levelControl.valueChanges.pipe(startWith('')),
      this.genderControl.valueChanges.pipe(startWith(''))
    ]).subscribe(() => {
      this.applyFilters();
    });

    this.categoryControl.valueChanges.subscribe((categoryId) => {
      if (categoryId) {
        this.filteredLevels = this.levels.filter(level => level.categoryId === Number(categoryId));
      } else {
        this.filteredLevels = [...this.levels];
      }
      this.levelControl.setValue('');
    });
  }

  private checkTimetableStatus(): void {
    this.timetableService.getAllTimetables().subscribe({
      next: (timetables) => {
        this.isTimetableAllowed = !timetables.some(t => t.year === this.currentAcademicYear);
      },
      error: () => {
        this.showError('خطأ في التحقق من الجدول الزمني');
        this.isTimetableAllowed = false;
      }
    });
  }

  private loadData(): void {
    this.classManagementService.getCategories().subscribe({
      next: (categories) => this.categories = categories,
      error: () => this.showError('خطأ في تحميل الفئات')
    });

    this.classManagementService.getLevels().subscribe({
      next: (levels) => {
        this.levels = levels;
        this.filteredLevels = [...levels];
      },
      error: () => this.showError('خطأ في تحميل المستويات')
    });

    this.loadStudentsData();
    this.loadClassesData();
  }

  private loadStudentsData(): void {
    this.classManagementService.getAllStudentsWithClasses(this.currentAcademicYear).subscribe({
      next: (students) => {
        this.allStudents = students;
        this.totalStudents = students.length;
        this.applyFilters();
      },
      error: () => this.showError('خطأ في تحميل بيانات الطلاب')
    });
  }

  private loadClassesData(): void {
    this.classManagementService.getAllClassesWithStudents(this.currentAcademicYear).subscribe({
      next: (classes) => {
        this.allClasses = classes;
        this.totalClasses = classes.length;
        this.applyFilters();
      },
      error: () => this.showError('خطأ في تحميل بيانات الفصول')
    });
  }

  private applyFilters(): void {
    if (this.viewMode === 'students') {
      this.filterStudents();
    } else {
      this.filterClasses();
    }
  }

  private filterStudents(): void {
    let filtered = [...this.allStudents];
    const searchTerm = this.searchControl.value?.toLowerCase() || '';
    if (searchTerm) {
      filtered = filtered.filter(
        student =>
          student.nom.toLowerCase().includes(searchTerm) ||
          student.prenom.toLowerCase().includes(searchTerm) ||
          student.className.toLowerCase().includes(searchTerm)
      );
    }
    const categoryId = this.categoryControl.value;
    if (categoryId) {
      filtered = filtered.filter(student => student.categoryId === Number(categoryId));
    }
    const levelId = this.levelControl.value;
    if (levelId) {
      filtered = filtered.filter(student => student.levelId === Number(levelId));
    }
    const gender = this.genderControl.value;
    if (gender) {
      filtered = filtered.filter(student => student.genre === gender);
    }
    this.studentsDataSource.data = filtered;
    this.studentsDataSource.paginator = this.paginator;
    this.studentsDataSource.sort = this.sort;
  }

  private filterClasses(): void {
    let filtered = [...this.allClasses];
    const searchTerm = this.searchControl.value?.toLowerCase() || '';
    if (searchTerm) {
      filtered = filtered.filter(
        classData =>
          classData.className.toLowerCase().includes(searchTerm) ||
          classData.levelName.toLowerCase().includes(searchTerm) ||
          classData.categoryName.toLowerCase().includes(searchTerm)
      );
    }
    const categoryId = this.categoryControl.value;
    if (categoryId) {
      filtered = filtered.filter(classData =>
        classData.students.some(student => student.categoryId === Number(categoryId))
      );
    }
    const levelId = this.levelControl.value;
    if (levelId) {
      filtered = filtered.filter(classData =>
        classData.students.some(student => student.levelId === Number(levelId))
      );
    }
    const gender = this.genderControl.value;
    if (gender) {
      if (gender === 'MIXED') {
        filtered = filtered.filter(classData => !classData.genre || classData.genre === 'MIXED');
      } else {
        filtered = filtered.filter(classData => classData.genre === gender);
      }
    }
    this.classesDataSource.data = filtered;
    this.classesDataSource.paginator = this.paginator;
    this.classesDataSource.sort = this.sort;
  }

  clearFilters(): void {
    this.searchControl.setValue('');
    this.categoryControl.setValue('');
    this.levelControl.setValue('');
    this.genderControl.setValue('');
  }

  canElevate(student: StudentInClass): boolean {
    return this.levels.some(
      level => level.categoryId === student.categoryId && level.order > student.levelOrder
    );
  }

  openCreateClassDialog(): void {
    const dialogRef = this.dialog.open(CreateClassDialogComponent, {
      width: '500px',
      direction: 'rtl'
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadData();
        this.showSuccess('تم إنشاء الفصل بنجاح');
      }
    });
  }

  openTransferDialog(student: StudentInClass, transferType: TransferType): void {
    const dialogRef = this.dialog.open(TransferStudentDialogComponent, {
      width: '600px',
      direction: 'rtl',
      data: { student, transferType, currentAcademicYear: this.currentAcademicYear }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result === true) {
        this.loadData();
        this.showSuccess('تم نقل الطالب بنجاح');
      } else if (result?.error) {
        this.showError(result.error);
      }
    });
  }

  viewStudentDetails(student: StudentInClass): void {
    this.showInfo(`عرض تفاصيل الطالب: ${student.nom} ${student.prenom}`);
  }

  viewClassStudents(classData: ClassWithStudents): void {
    this.viewMode = 'students';
    this.levelControl.setValue(classData.students[0]?.levelId ? String(classData.students[0].levelId) : '');
    this.searchControl.setValue(classData.className);
  }

  bulkTransferFromClass(classData: ClassWithStudents): void {
    this.showInfo(`نقل جماعي من فصل: ${classData.className}`);
  }

  getGenreColor(genre: string | null): string {
    switch (genre) {
      case 'HOMME': return 'primary';
      case 'FEMME': return 'accent';
      case 'MIXED': return 'basic';
      default: return 'basic';
    }
  }

  getGenreLabel(genre: string | null): string {
    switch (genre) {
      case 'HOMME': return 'ذكور';
      case 'FEMME': return 'إناث';
      case 'MIXED': return 'مختلط';
      default: return 'مختلط';
    }
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 3000, panelClass: 'success-snackbar' });
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 5000, panelClass: 'error-snackbar' });
  }

  private showInfo(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 3000, panelClass: 'info-snackbar' });
  }
}