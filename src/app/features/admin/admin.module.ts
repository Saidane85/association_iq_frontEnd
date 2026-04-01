import { NgModule, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatMenuModule } from '@angular/material/menu';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../../shared/shared.module';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatSortModule } from '@angular/material/sort';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatBadgeModule } from '@angular/material/badge';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';

import { AdminRoutingModule } from './admin-routing.module';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { UserManagementComponent } from './pages/user-management/user-management.component';
import { ReportsComponent } from './pages/reports/reports.component';

// Register components
import { AdminAgentRegisterComponent } from './pages/user-management/agent-register/admin-agent-register.component';
import { AdminCandidateRegisterComponent } from './pages/user-management/candidate-register/admin-candidate-register';
import { FamilyRegisterComponent } from './pages/user-management/family-register/family-register.component';
import { AdminParentRegisterComponent } from './pages/user-management/parent-register/admin-parent-register.component';
import { AdminTeacherRegisterComponent } from './pages/user-management/teacher-register/admin-teacher-register.component';
import { UserDetailsComponent } from './pages/user-management/user-details-component/user-details-component.component';

import { DatePipe } from '@angular/common';
// System Management Components
import { SystemManagementComponent } from './pages/system-management/system-management.component';
import { CategoryManagementComponent } from './pages/system-management/category-management/category-management.component';
import { LevelManagementComponent } from './pages/system-management/level-management/level-management.component';
import { RoomManagementComponent } from './pages/system-management/room-management/room-management.component';
import { TimeSlotManagementComponent } from './pages/system-management/time-slot-management/time-slot-management.component';
import { RegistrationPeriodManagementComponent } from './pages/system-management/registration-period-management/registration-period-management.component';
import { AcademicYearManagementComponent } from './pages/system-management/academic-year-management/academic-year-management.component';
import { CloseRegistrationDialogComponent } from './pages/system-management/close-registration-dialog-component/close-registration-dialog-component.component';
import { AssignmentDashboardComponent } from './pages/system-management/assignment-dashboard/assignment-dashboard.component';

import { TimetableModule } from '../timetable/timetable.module';
import { AdminClassListComponent } from './pages/system-management/admin-class-list/admin-class-list.component';
import { AdminStudentAssignmentsComponent } from './pages/system-management/admin-student-assignments/admin-student-assignments.component';
import { ClassStudentManagementComponent } from './pages/system-management/class-student-management/class-student-management.component';
import { CreateClassDialogComponent } from './pages/system-management/admin-class-form/create-class-dialog.component';
import { TransferStudentDialogComponent } from './pages/system-management/admin-student-transfer/transfer-student-dialog.component';
import { ConfirmationDialogComponent } from './pages/system-management/confirmation-dialog.component';
import { AssignmentSummaryComponent } from './pages/reports/assignment-summary/assignment-summary.component';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';
import { ExamTypeManageComponent } from './pages/system-management/exam-type-manage/exam-type-manage.component';
import { CategorySelectionDialogComponent } from './pages/system-management/category-selection-dialog/category-selection-dialog.component';
import { StudentManagementComponent } from './pages/system-management/student-management/student-management.component';
import { MatIconModule } from '@angular/material/icon';
import { StatisticsResultsComponent } from './pages/reports/statistics-results/statistics-results.component';

@NgModule({
  declarations: [
    DashboardComponent,
    // StudentManagementComponent is standalone and should be imported, not declared
    ConfirmationDialogComponent,
    UserManagementComponent,
    ReportsComponent,
    AdminAgentRegisterComponent,
    AdminCandidateRegisterComponent,
    AcademicYearManagementComponent,
    FamilyRegisterComponent,
    AdminParentRegisterComponent,
    AdminTeacherRegisterComponent,
    UserDetailsComponent,
    SystemManagementComponent,
    CategoryManagementComponent,
    LevelManagementComponent,
    RoomManagementComponent,
    TimeSlotManagementComponent,
    RegistrationPeriodManagementComponent,
    CloseRegistrationDialogComponent,
    AssignmentDashboardComponent,
    AdminClassListComponent,
    CreateClassDialogComponent,
    TransferStudentDialogComponent,
    ClassStudentManagementComponent,
    AssignmentSummaryComponent,
    AdminLayoutComponent,
    ExamTypeManageComponent,
    CategorySelectionDialogComponent,
    StatisticsResultsComponent,
  ],
  imports: [
    CommonModule,
    AdminRoutingModule,
    ReactiveFormsModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatChipsModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatIconModule ,
    MatDialogModule,
    MatSnackBarModule,
    MatMenuModule,
    MatSelectModule,
    MatCheckboxModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonToggleModule,
    MatSlideToggleModule,
    MatBadgeModule,
    MatTabsModule,
    MatTooltipModule,
  
    TimetableModule,
    TimetableModule,
    SharedModule,
    MatPaginatorModule,
    StudentManagementComponent,
  ],
  exports: [FamilyRegisterComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AdminModule {}