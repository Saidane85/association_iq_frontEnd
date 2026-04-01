import { Component, OnInit } from "@angular/core";
import { Router } from "@angular/router";

import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { AcademicYearService } from "src/app/core/services/academic-year.service";

@Component({
  selector: "app-dashboard",
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
})
export class DashboardComponent implements OnInit {
  // Academic year info
  currentAcademicYear$!: Observable<string>;
  
  // Quick access links - using your actual routes
  quickLinks = [
    { title: "إدارة المستخدمين", icon: "people", route: "/admin/users" },
    { title: "الجداول الزمنية", icon: "calendar_today", route: "/admin/timetables" },
    { title: "إدارة الفئات", icon: "category", route: "/admin/system-management/categories" },
    { title: "التقارير", icon: "assessment", route: "/admin/reports" },
    { title: "إدارة التعيينات", icon: "assignment", route: "/admin/academic-year/assignment-management" },
    { title: "ملخص النتائج", icon: "analytics", route: "/admin/academic-year/result-summary" },
    { title: "إدارة فصول الطلاب", icon: "school", route: "/admin/academic-year/Student-class-management" },
    { title: "إدارة المستويات", icon: "stairs", route: "/admin/system-management/levels" },
  ];

  // Main action cards - using your actual routes
  actionCards = [
    {
      title: "إدارة المستخدمين",
      icon: "people",
      description: "إضافة وتعديل وإدارة المستخدمين في النظام",
      route: "/admin/users",
      color: "#388e3c",
    },
    {
      title: "إدارة السنة الدراسية",
      icon: "school",
      description: "إدارة السنة الدراسية والفترات الزمنية",
      route: "/admin/academic-year",
      color: "#8bc34a",
    },
    {
      title: "الجداول الزمنية",
      icon: "calendar_today",
      description: "إنشاء وتعديل الجداول الزمنية",
      route: "/admin/timetables",
      color: "#dce775",
    },
    {
      title: "التقارير",
      icon: "assessment",
      description: "عرض وتصدير التقارير المختلفة",
      route: "/admin/reports",
      color: "#8bc34a",
    },
  ];

  // System modules - using your actual routes
  systemModules = [
    { title: "إدارة الفئات", icon: "category", route: "/admin/system-management/categories" },
    { title: "إدارة المستويات", icon: "stairs", route: "/admin/system-management/levels" },
    { title: "إدارة الغرف", icon: "meeting_room", route: "/admin/system-management/rooms" },
    { title: "إدارة الفترات الزمنية", icon: "schedule", route: "/admin/system-management/time-slots" },
    { title: "إدارة السنة الدراسية", icon: "event", route: "/admin/academic-year" },
    { title: "إدارة فترات التسجيل", icon: "date_range", route: "/admin/academic-year/registration-period" },
  ];

  constructor(
    private router: Router,
    private academicYearService: AcademicYearService
  ) {}

  ngOnInit(): void {
    // Get current academic year using your service
    this.currentAcademicYear$ = this.academicYearService.getCurrentAcademicYear();
  }

  // Navigate to a specific route
  navigateTo(route: string): void {
    this.router.navigate([route]);
  }
}