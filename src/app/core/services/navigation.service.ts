import { Injectable } from "@angular/core"
import { BehaviorSubject,  Observable } from "rxjs"

export interface NavItem {
  title: string
  titleAr: string
  icon: string
  path: string
  expanded?: boolean
  children?: NavItem[]
}

export interface NavigationConfig {
  sidebarItems: NavItem[]
  navbarItems: NavItem[]
}

@Injectable({
  providedIn: "root",
})
export class NavigationService {
  private navigationConfig = new BehaviorSubject<NavigationConfig>({ sidebarItems: [], navbarItems: [] })

  constructor() {}

  getNavigationForRole(role: string): NavigationConfig {
    const cleanRole = role.replace("ROLE_", "").toUpperCase()

    switch (cleanRole) {
      case "ADMIN":
        return this.getAdminNavigation()
      case "ENSEIGNANT":
        return this.getTeacherNavigation()
      case "AGENT":
        return this.getAgentNavigation()
      case "PARENT":
        return this.getParentNavigation()
      case "CANDIDATE":
      case "CONDIDAT":
        return this.getCandidateNavigation()
      default:
        console.warn("Unknown role:", cleanRole)
        return { sidebarItems: [], navbarItems: [] }
    }
  }

  private getAdminNavigation(): NavigationConfig {
    return {
      sidebarItems: [
        {
          title: "Dashboard",
          titleAr: "لوحة التحكم",
          icon: "dashboard",
          path: "/dashboard/admin",
        },
        {
          title: "Users Management",
          titleAr: "إدارة المستخدمين",
          icon: "people",
          path: "/dashboard/admin/users",
          expanded: false,
          children: [
            {
              title: "View All Users",
              titleAr: "عرض المستخدمين",
              icon: "list",
              path: "/dashboard/admin/users",
            },
            {
              title: "Add User",
              titleAr: "إضافة مستخدم",
              icon: "person_add",
              path: "#",
              expanded: false,
              children: [
                {
                  title: "Register Family",
                  titleAr: "تسجيل عائلة",
                  icon: "family_restroom",
                  path: "/dashboard/admin/users/register-family",
                },
                {
                  title: "Register Teacher",
                  titleAr: "تسجيل معلم",
                  icon: "school",
                  path: "/dashboard/admin/users/register-teacher",
                },
                {
                  title: "Register Candidate",
                  titleAr: "تسجيل طالب",
                  icon: "person_add",
                  path: "/dashboard/admin/users/register-candidate",
                },
                {
                  title: "Register Agent",
                  titleAr: "تسجيل عون إداري",
                  icon: "support_agent",
                  path: "/dashboard/admin/users/register-agent",
                },
               
              ],
            },
          ],
        },
        {
          title: "Academic Year Management",
          titleAr: "إدارة السنة الدراسية",
          icon: "event",
          path: "/dashboard/admin/academic-year",
          expanded: false,
          children: [
            {
              title: "Academic Year Settings",
              titleAr: "إعدادات السنة الدراسية",
              icon: "settings",
              path: "/dashboard/admin/academic-year",
            },
            {
              title: "Registration Period",
              titleAr: "فترة التسجيل",
              icon: "date_range",
              path: "/dashboard/admin/academic-year/registration-period",
            },
            {
              title: "Student Assignment",
              titleAr: "تعيين الطلاب",
              icon: "assignment_ind",
              path: "/dashboard/admin/academic-year/assignment-management",
            },
             
             {
              title: "Student-Class Management",
              titleAr: "إدارة الطلاب والفصول",
              icon: "class",
                
              path: "/dashboard/admin/academic-year/Student-class-management",
            },

             {
              title: "Student-Class Management",
              titleAr: " إدارة الطلاب والنتائج",
              icon: "class",
                
              path: "/dashboard/admin/academic-year/Student-result-management",
            },
          ],
        },
        {
          title: "System Management",
          titleAr: "إدارة النظام",
          icon: "settings_applications",
          path: "/dashboard/academic-year/Student-result-management",
          expanded: false,
          children: [
            {
              title: "Categories",
              titleAr: "التصنيفات",
              icon: "category",
              path: "/dashboard/admin/system-management/categories",
            },
            {
              title: "Levels",
              titleAr: "المستويات",
              icon: "stacked_bar_chart",
              path: "/dashboard/admin/system-management/levels",
            },
            {
              title: "Rooms",
              titleAr: "القاعات",
              icon: "meeting_room",
              path: "/dashboard/admin/system-management/rooms",
            },
            {
              title: "Time Slots",
              titleAr: "فترات الوقت",
              icon: "schedule",
              path: "/dashboard/admin/system-management/time-slots",
            },
          ],
        },
        // ✅ UPDATED: Clean timetable navigation structure
        {
          title: "Timetable Management",
          titleAr: "إدارة الجداول الزمنية",
          icon: "calendar_today",
          path: "/dashboard/admin/timetables",
          expanded: false,
          children: [
            {
              title: "Timetable Hub",
              titleAr: "مركز الجداول الزمنية",
              icon: "dashboard",
              path: "/dashboard/admin/timetables",
            },
           
          ],
        },
        {
          title: " Reports",
          titleAr: " التقارير",
          icon: "settings",
          path: "/dashboard/admin/settings",
          expanded: false,
          children: [
            {
              title: "Reports",
              titleAr: "احصائيات التسجيل",
              icon: "assessment",
              path: "/dashboard/admin/academic-year/assignment-summary",
            },
              {
              title: "Reports",
              titleAr: "احصائيات النتائج",
              icon: "assessment",
              path: "/dashboard/admin/academic-year/result-summary",
            },
           
          ],
        },
      ],
      navbarItems: [
        {
          title: "Profile",
          titleAr: "الملف الشخصي",
          icon: "person",
          path: "/dashboard/admin/profile",
        },
        {
          title: "Settings",
          titleAr: "الإعدادات",
          icon: "settings",
          path: "/dashboard/admin/settings",
        },
      ],
    }
  }

  // ... keep your other navigation methods unchanged

  private getTeacherNavigation(): NavigationConfig {
    return {
      sidebarItems: [
        {
          title: "Dashboard",
          titleAr: "لوحة التحكم",
          icon: "dashboard",
          path: "/dashboard/teacher",
        },
        {
          title: "My Schedule",
          titleAr: "جدولي",
          icon: "schedule",
          path: "/dashboard/teacher/schedule",
        },
        {
          title: "My Classes",
          titleAr: "فصولي",
          icon: "class",
          path: "/dashboard/teacher/classes",
        },
        {
          title: "Students",
          titleAr: "الطلاب",
          icon: "people",
          path: "/dashboard/teacher/students",
        },
      ],
      navbarItems: [
        {
          title: "Profile",
          titleAr: "الملف الشخصي",
          icon: "person",
          path: "/dashboard/teacher/profile",
        },
      ],
    }
  }

  private getAgentNavigation(): NavigationConfig {
    return {
      sidebarItems: [
        {
          title: "Dashboard",
          titleAr: "لوحة التحكم",
          icon: "dashboard",
          path: "/dashboard/agent",
        },
        {
          title: "Registration",
          titleAr: "التسجيل",
          icon: "how_to_reg",
          path: "/dashboard/agent/registration",
        },
        {
          title: "Candidates",
          titleAr: "المترشحون",
          icon: "people",
          path: "/dashboard/agent/candidates",
        },
      ],
      navbarItems: [
        {
          title: "Profile",
          titleAr: "الملف الشخصي",
          icon: "person",
          path: "/dashboard/agent/profile",
        },
      ],
    }
  }

  private getParentNavigation(): NavigationConfig {
    return {
      sidebarItems: [
        {
          title: "Dashboard",
          titleAr: "لوحة التحكم",
          icon: "dashboard",
          path: "/dashboard/parent",
        },
        {
          title: "My Children",
          titleAr: "أبنائي",
          icon: "family_restroom",
          path: "/dashboard/parent/children",
        },
        {
          title: "Register Child",
          titleAr: "تسجيل طفل جديد",
          icon: "person_add",
          path: "/dashboard/parent/register-child",
        },
        {
          title: "Schedule",
          titleAr: "الجدول الزمني",
          icon: "schedule",
          path: "/dashboard/parent/schedule",
        },
      ],
      navbarItems: [
        {
          title: "Profile",
          titleAr: "الملف الشخصي",
          icon: "person",
          path: "/dashboard/parent/profile",
        },
      ],
    }
  }

  private getCandidateNavigation(): NavigationConfig {
    return {
      sidebarItems: [
        {
          title: "Dashboard",
          titleAr: "لوحة التحكم",
          icon: "dashboard",
          path: "/dashboard/candidate",
        },
        {
          title: "My Schedule",
          titleAr: "جدولي",
          icon: "schedule",
          path: "/dashboard/candidate/schedule",
        },
        {
          title: "My Classes",
          titleAr: "فصولي",
          icon: "class",
          path: "/dashboard/candidate/classes",
        },
      ],
      navbarItems: [
        {
          title: "Profile",
          titleAr: "الملف الشخصي",
          icon: "person",
          path: "/dashboard/candidate/profile",
        },
      ],
    }
  }

  updateNavigation(role: string): void {
    console.log("Updating navigation for role:", role)
    const config = this.getNavigationForRole(role)
    console.log("Navigation config:", config)
    this.navigationConfig.next(config)
  }

  getNavigation(): Observable<NavigationConfig> {
    return this.navigationConfig.asObservable()
  }
}
