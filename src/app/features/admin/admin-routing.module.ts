import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { DashboardComponent } from "./pages/dashboard/dashboard.component";
import { UserManagementComponent } from "./pages/user-management/user-management.component";
import { ReportsComponent } from "./pages/reports/reports.component";
import { AdminAgentRegisterComponent } from "./pages/user-management/agent-register/admin-agent-register.component";
import { AdminCandidateRegisterComponent } from "./pages/user-management/candidate-register/admin-candidate-register";
import { FamilyRegisterComponent } from "./pages/user-management/family-register/family-register.component";
import { AdminParentRegisterComponent } from "./pages/user-management/parent-register/admin-parent-register.component";
import { AdminTeacherRegisterComponent } from "./pages/user-management/teacher-register/admin-teacher-register.component";
import { SystemManagementComponent } from "./pages/system-management/system-management.component";
import { CategoryManagementComponent } from "./pages/system-management/category-management/category-management.component";
import { LevelManagementComponent } from "./pages/system-management/level-management/level-management.component";
import { RoomManagementComponent } from "./pages/system-management/room-management/room-management.component";
import { TimeSlotManagementComponent } from "./pages/system-management/time-slot-management/time-slot-management.component";
import { AcademicYearManagementComponent } from "./pages/system-management/academic-year-management/academic-year-management.component";
import { RegistrationPeriodManagementComponent } from "./pages/system-management/registration-period-management/registration-period-management.component";
import { NotificationCenterComponent } from "src/app/shared/components/notification-center/notification-center.component";
import { AssignmentDashboardComponent } from "./pages/system-management/assignment-dashboard/assignment-dashboard.component";
import { TimetableSelectorComponent } from "../timetable/timetable-selector/timetable-selector.component";
import { TimetableParametersComponent } from "../timetable/timetable-parameters/timetable-parameters.component";
import { TimetableGridComponent } from "../timetable/timetable-grid/timetable-grid.component";
import { ClassStudentManagementComponent } from "./pages/system-management/class-student-management/class-student-management.component";
import { AssignmentSummaryComponent } from "./pages/reports/assignment-summary/assignment-summary.component";
import { AdminLayoutComponent } from "./layouts/admin-layout/admin-layout.component";
import { StudentManagementComponent } from "./pages/system-management/student-management/student-management.component";
import { StatisticsResultsComponent } from "./pages/reports/statistics-results/statistics-results.component";

const routes: Routes = [
  {
    path: "",
    component: AdminLayoutComponent, // Utilisez AdminLayoutComponent comme parent
    children: [
      { path: "", redirectTo: "dashboard", pathMatch: "full" },
      { path: "dashboard", component: DashboardComponent },
      { path: "users", component: UserManagementComponent },
      { path: "users/register-agent", component: AdminAgentRegisterComponent },
      { path: "users/register-candidate", component: AdminCandidateRegisterComponent },
      { path: "users/register-family", component: FamilyRegisterComponent },
      { path: "users/register-parent", component: AdminParentRegisterComponent },
      { path: "users/register-teacher", component: AdminTeacherRegisterComponent },
      { path: "reports", component: ReportsComponent },
      // Timetable routes
      { path: "timetables", component: TimetableSelectorComponent, data: { title: "إدارة الجداول الزمنية" } },
      { path: "timetables/parameters", component: TimetableParametersComponent, data: { title: "إعدادات الجدول الزمني" } },
      { path: "timetables/:id", component: TimetableGridComponent, data: { title: "عرض الجدول الزمني" } },
      { path: "timetables/management", redirectTo: "timetables", pathMatch: "full" },
      { path: "timetables/new", redirectTo: "timetables", pathMatch: "full" },
      // Academic year routes
      { path: "academic-year", component: AcademicYearManagementComponent },
      { path: "academic-year/registration-period", component: RegistrationPeriodManagementComponent },
      { path: "academic-year/assignment-management", component: AssignmentDashboardComponent },
      { path: "academic-year/assignment-summary", component: AssignmentSummaryComponent },
      { path: "academic-year/result-summary", component: StatisticsResultsComponent },

      { path: "academic-year/Student-class-management", component: ClassStudentManagementComponent },
      { path: "academic-year/Student-result-management", component: StudentManagementComponent },

      // System management routes
      {
        path: "system-management",
        component: SystemManagementComponent,
        children: [
          { path: "", redirectTo: "categories", pathMatch: "full" },
          { path: "categories", component: CategoryManagementComponent },
          { path: "levels", component: LevelManagementComponent },
          { path: "rooms", component: RoomManagementComponent },
          { path: "time-slots", component: TimeSlotManagementComponent },
        ],
      },
      { path: "notifications", component: NotificationCenterComponent },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}