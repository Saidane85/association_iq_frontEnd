import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface MenuItem {
  title: string;
  icon: string;
  route: string;
  expanded?: boolean;
  children?: MenuItem[];
  roles?: string[];
}

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
  @Input() isOpen = true;
  @Output() toggleSidebar = new EventEmitter<void>();

  currentUserRole: string | null = null;
  filteredMenuItems: MenuItem[] = [];

  private allMenuItems: MenuItem[] = [
    {
      title: 'الرئيسية',
      icon: 'home',
      route: '/dashboard',
      roles: ['ADMIN', 'ENSEIGANT', 'CONDIDAT', 'PARENT', 'AGENT']
    },
    // Admin Menu Items
    {
      title: 'لوحة التحكم',
      icon: 'dashboard',
      route: '/admin',
      roles: ['ADMIN']
    },
    {
      title: 'إدارة المستخدمين',
      icon: 'people',
      route: '/admin/users',
      roles: ['ADMIN'],
      expanded: false,
      children: [
        { title: 'عرض المستخدمين', icon: 'list', route: '/admin/users' },
        { title: 'إضافة مستخدم', icon: 'person_add', route: '', expanded: false, children: [
          { title: 'تسجيل عائلة', icon: 'family_restroom', route: '/admin/users/register-family' },
          { title: 'تسجيل معلم', icon: 'school', route: '/admin/users/register-teacher' },
          { title: 'تسجيل طالب', icon: 'person_add', route: '/admin/users/register-candidate' },
          { title: 'TEST تسجيل عون إداري', icon: 'support_agent', route: '/admin/users/register-agent' },
          { title: 'TEST تسجيل ولي أمر', icon: 'supervisor_account', route: '/admin/users/register-parent' }
        ]}
      ]
    },
    {
      title: 'إدارة السنة الدراسية',
      icon: 'event',
      route: '/admin/academic-year',
      roles: ['ADMIN']
    },
    {
      title: 'إدارة النظام',
      icon: 'settings_applications',
      route: '/admin/system-management',
      roles: ['ADMIN'],
      expanded: false,
      children: [
        { title: 'التصنيفات', icon: 'category', route: '/admin/system-management/categories' },
        { title: 'المستويات', icon: 'stacked_bar_chart', route: '/admin/system-management/levels' },
        { title: 'القاعات', icon: 'meeting_room', route: '/admin/system-management/rooms' },
        { title: 'فترات الوقت', icon: 'schedule', route: '/admin/system-management/time-slots' },
        { 
          title: 'فترة التسجيل', 
          icon: 'date_range', 
          route: '/admin/academic-year/registration-period' 
        },
        {
          title: 
          'تعيين الطلاب ',
          icon: 'date_range',
          route: '/dashboard/admin/academic-year/assigment-management'
        } ,
       
         {
            
              title: "إدارة الطلاب والفصول",
              icon: "class",
              route: "/dashboard/admin/academic-year/Student-class-management",
            },

          {
            
              title: "إدارة الطلاب والنتائج",
              icon: "class",
              route: "/dashboard/admin/academic-year/Student-result-management",
            },
            
      ]
    },
    {
      title: 'إدارة الجداول',
      icon: 'calendar_today',
      route: '/admin/timetables',
      roles: ['ADMIN'],
      expanded: false,
      children: [
        { title: 'عرض الجداول', icon: 'list', route: '/admin/timetables' },
        { title: 'إنشاء جدول', icon: 'add', route: '/admin/timetables/new' }
      ]
    },
    {
      title: 'التقارير',
      icon: 'settings',
      route: '/admin/settings',
      roles: ['ADMIN'],
      expanded: false,
      children: [
       {
              title: "احصائيات التسجيل",
              icon: "assignment_ind",
              route: "/dashboard/admin/academic-year/assignment-summary",
            },
               {
              title: "احصائيات التسجيل",
              icon: "assignment_ind",
              route: "/dashboard/admin/academic-year/result-summary",
            },
        { title: 'التقارير', icon: 'assessment', route: '/admin/reports' }
      ]
    },
  
  
    {
      title: 'مركز الإشعارات',
      icon: 'notifications',
      route: '/admin/notifications',
      roles: ['ADMIN']
    },
  
  
    // Teacher Menu Items (only visible to teachers)
    {
      title: 'جدولي',
      icon: 'schedule',
      route: '/dashboard/teacher/schedule',
      roles: ['ENSEIGANT']
    },
    {
      title: 'الفصول',
      icon: 'class',
      route: '/dashboard/teacher/classes',
      roles: ['ENSEIGANT']
    },
    // Candidate Menu Items (only visible to candidates)
    {
      title: 'دروسي',
      icon: 'school',
      route: '/dashboard/candidate/courses',
      roles: ['CONDIDAT']
    },
    {
      title: 'جدولي',
      icon: 'schedule',
      route: '/dashboard/candidate/schedule',
      roles: ['CONDIDAT']
    },
    // Parent Menu Items (only visible to parents)
    {
      title: 'أبنائي',
      icon: 'child_care',
      route: '/dashboard/parent/children',
      roles: ['PARENT']
    },
    {
      title: 'التقدم',
      icon: 'trending_up',
      route: '/dashboard/parent/progress',
      roles: ['PARENT']
    },
    // Agent Menu Items (only visible to agents)
    {
      title: 'التسجيلات',
      icon: 'how_to_reg',
      route: '/dashboard/agent/registrations',
      roles: ['AGENT']
    },
    {
      title: 'الدفعات',
      icon: 'payment',
      route: '/dashboard/agent/payments',
      roles: ['AGENT']
    }
  ];

  constructor(
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.authService.getCurrentUser().subscribe(user => {
      if (user) {
        this.currentUserRole = user.role;
        this.filterMenuItems();
      }
    });
  }

  private filterMenuItems(): void {
    if (!this.currentUserRole) {
      this.filteredMenuItems = [];
      return;
    }

    this.filteredMenuItems = this.allMenuItems.filter(item => 
      item.roles?.includes(this.currentUserRole!)
    );
  }

  isRouteActive(route: string): boolean {
    return this.router.isActive(route, {
      paths: 'subset',
      queryParams: 'subset',
      fragment: 'ignored',
      matrixParams: 'ignored'
    });
  }

  toggleExpand(item: MenuItem): void {
    if (item.children && item.children.length > 0) {
      item.expanded = !item.expanded;
    } else {
      this.navigateTo(item.route);
    }
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  logout(): void {
    this.authService.logout().subscribe(() => {
      this.router.navigate(['/auth/login']);
    });
  }
}