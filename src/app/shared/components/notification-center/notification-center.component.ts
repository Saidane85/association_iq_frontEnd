import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { trigger, transition, style, animate } from '@angular/animations';
import { AcademicYearService } from 'src/app/core/services/academic-year.service';
import { SystemParameterService } from 'src/app/core/services/system-parameter.service';

export interface Notification {
  id: number;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  date: Date;
  read: boolean;
  link?: string;
}

export interface RegistrationConfig {
  registrationActive: boolean;
  registrationStartDate: string;
  registrationEndDate: string;
}

@Component({
  selector: 'app-notification-center',
  templateUrl: './notification-center.component.html',
  styleUrls: ['./notification-center.component.scss'],
  animations: [
    trigger('slideInOut', [
      transition(':enter', [
        style({ transform: 'scale(0.95)', opacity: 0 }),
        animate('150ms ease-out', style({ transform: 'scale(1)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('100ms ease-in', style({ transform: 'scale(0.95)', opacity: 0 }))
      ])
    ]),
    trigger('notificationItem', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(20px)' }),
        animate('200ms ease-out')
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0, height: 0, padding: 0 }))
      ])
    ])
  ]
})
export class NotificationCenterComponent implements OnInit {
  notifications: Notification[] = [];
  unreadCount = 0;
  showNotifications = false;
  isLoading = false;

  constructor(
    private academicYearService: AcademicYearService,
    private snackBar: MatSnackBar,
    private systemParameterService: SystemParameterService
  ) { }

  ngOnInit(): void {
    this.loadNotifications();
    this.checkRegistrationNotifications();
    
    // Check for registration related notifications every hour
    setInterval(() => {
      this.checkRegistrationNotifications();
    }, 3600000);
  }

  loadNotifications(): void {
    this.notifications = [
      {
        id: 1,
        title: 'مرحباً بك في نظام الإدارة',
        message: 'مرحباً بك في نظام إدارة المؤسسة التعليمية',
        type: 'info',
        date: new Date(),
        read: false
      }
    ];
    this.updateUnreadCount();
  }

  checkRegistrationNotifications(): void {
    this.isLoading = true;
    
    this.systemParameterService.getRegistrationConfig().subscribe({
      next: (data: RegistrationConfig) => {
        this.isLoading = false;
        
        if (!data.registrationActive) return;
        
        const today = new Date();
        const endDate = new Date(data.registrationEndDate);
        // Calculate days until registration ends
        const timeDiff = endDate.getTime() - today.getTime();
        const daysUntilRegistrationEnds = Math.ceil(timeDiff / (1000 * 3600 * 24));
        
        // If registration is ending soon, add notification
        if (daysUntilRegistrationEnds <= 7 && daysUntilRegistrationEnds > 0) {
          this.addNotification({
            id: Date.now(),
            title: 'فترة التسجيل تنتهي قريباً',
            message: `فترة التسجيل ستنتهي خلال ${daysUntilRegistrationEnds} ${daysUntilRegistrationEnds === 1 ? 'يوم' : 'أيام'}. استعد لتوزيع الطلاب على الفصول.`,
            type: 'warning',
            date: new Date(),
            read: false,
            link: '/dashboard/admin/academic-year'
          });
        }
        
        // If end date has passed, add error notification
        if (daysUntilRegistrationEnds <= 0) {
          this.addNotification({
            id: Date.now(),
            title: 'انتهت فترة التسجيل',
            message: 'انتهت فترة التسجيل! سيتم إغلاق التسجيل تلقائياً.',
            type: 'error',
            date: new Date(),
            read: false,
            link: '/dashboard/admin/academic-year'
          });
        }
      },
      error: (error: any) => {
        this.isLoading = false;
        console.error('Error checking registration period:', error);
      }
    });
  }

  addNotification(notification: Notification): void {
    // Check if we already have a similar notification to avoid duplicates
    const existingSimilar = this.notifications.find(n => 
      n.title === notification.title && 
      n.type === notification.type && 
      !n.read
    );
    
    if (!existingSimilar) {
      this.notifications.unshift(notification);
      this.updateUnreadCount();
      
      // Show a snackbar for the new notification
      this.snackBar.open(notification.title, 'عرض', {
        duration: 5000,
        panelClass: [`${notification.type}-snackbar`]
      }).onAction().subscribe(() => {
        this.toggleNotifications();
      });
    }
  }

  markAsRead(notification: Notification): void {
    notification.read = true;
    this.updateUnreadCount();
  }

  markAllAsRead(): void {
    this.notifications.forEach(notification => {
      notification.read = true;
    });
    this.updateUnreadCount();
  }

  private updateUnreadCount(): void {
    this.unreadCount = this.notifications.filter(n => !n.read).length;
  }

  toggleNotifications(): void {
    this.showNotifications = !this.showNotifications;
  }

  deleteNotification(id: number): void {
    this.notifications = this.notifications.filter(n => n.id !== id);
    this.updateUnreadCount();
  }

  navigateTo(link?: string): void {
    if (link) {
      window.location.href = link;
    }
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'info': return 'info';
      case 'warning': return 'warning';
      case 'error': return 'error';
      case 'success': return 'check_circle';
      default: return 'notifications';
    }
  }

  getNotificationColor(type: string): string {
    switch (type) {
      case 'info': return 'primary';
      case 'warning': return 'accent';
      case 'error': return 'warn';
      case 'success': return 'primary';
      default: return '';
    }
  }

  trackByNotificationId(index: number, notification: Notification): number {
    return notification.id;
  }
}
