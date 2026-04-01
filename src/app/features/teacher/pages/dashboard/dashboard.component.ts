import { Component, OnInit } from '@angular/core';
import { AcademicYearService } from 'src/app/core/services/academic-year.service';
import { ProfileService } from 'src/app/core/services/profile.service';
import { TeacherService } from 'src/app/core/services/teacher.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-teacher-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  activeTab: 'schedule' | 'students' | 'profile' = 'schedule';
  schedule: any[] = [];
  students: any[] = []; // Changed from candidates to students for consistency
  notes: { [key: number]: string } = {};
  userProfile: any = null;
  profileForm: any = {};
  isEditingProfile = false;
  isLoading = false;
  error: string | null = null;
  message: string | null = null;
  allStudents: any[] = []; // Store all students
  filteredStudents: any[] = []; // Students filtered by class
    availableClasses: string[] = [];
  selectedClass: string = '';
  constructor(
    private teacherService: TeacherService,
    private profileService: ProfileService,
    private academicYearService: AcademicYearService,
        private router: Router,
    
  ) {}

  ngOnInit(): void {
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading = true;
    this.profileService.getUserProfile().subscribe({
      next: (profile) => {
        this.userProfile = profile;
        this.profileForm = {
          prenom: profile.prenom,
          nom: profile.nom,
          email: profile.email,
          telephone: profile.telephone,
          adresse: profile.adresse,
          cin: profile.cin,
          dateNaissance: profile.dateNaissance
        };
        this.loadSchedule();
      },
      error: (err) => {
        this.error = 'فشل تحميل بيانات الملف الشخصي';
        this.isLoading = false;
      }
    });
  }

// Update the schedule transformation in loadSchedule()
loadSchedule(): void {
  this.isLoading = true;
  this.teacherService.getTeacherSchedule().subscribe({
    next: (sessions) => {
      // Transform session data for teacher view
      this.schedule = sessions.map(session => ({
        id: session.id,
        day: session.day,
        time: `${session.timeSlotStartTime} - ${session.timeSlotEndTime}`,
        class: session.className,
        level: session.levelName,
        room: session.roomName,
        studentCount: session.classStudentCount,
        roomType: session.roomType,
        mosque: session.mosqueName,
        category: session.categoryName
      }));
      this.isLoading = false;
    },
    error: (err) => {
      this.error = 'Failed to load schedule';
      this.isLoading = false;
    }
  });
}

  loadStudents(): void {
    this.isLoading = true;
    this.teacherService.getClassCandidates().subscribe({
      next: (students) => {
        this.allStudents = students;
        this.availableClasses = [...new Set(students.map(s => s.className))];
        this.filterStudents();
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'فشل تحميل قائمة الطلاب';
        this.isLoading = false;
      }
    });
  }
 saveNote(studentId: number, classId: number, note: string): void {
    if (!note.trim()) return;

    this.isLoading = true;
    this.academicYearService.getCurrentAcademicYear().subscribe({
      next: (year) => {
        this.teacherService.addCandidateNote(studentId, classId, note, year).subscribe({
          next: () => {
            this.notes[studentId] = '';
            this.isLoading = false;
          },
          error: (err) => {
            this.error = 'فشل حفظ الملاحظة';
            this.isLoading = false;
          }
        });
      },
      error: (err) => {
        this.error = 'فشل تحميل السنة الأكاديمية';
        this.isLoading = false;
      }
    });
  }
  filterStudents(): void {
    if (this.selectedClass) {
      this.filteredStudents = this.allStudents.filter(
        student => student.className === this.selectedClass
      );
    } else {
      this.filteredStudents = [...this.allStudents];
    }
  }

  onClassChange(): void {
    this.filterStudents();
  }
  updateProfile(): void {
    this.isLoading = true;
    this.profileService.updateProfile(this.profileForm).subscribe({
      next: (updatedProfile) => {
        this.userProfile = updatedProfile;
        this.isEditingProfile = false;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'فشل تحديث الملف الشخصي';
        this.isLoading = false;
      }
    });
  }

  changePassword(current: string, newPass: string): void {
    this.isLoading = true;
    this.profileService.changePassword(current, newPass).subscribe({
      next: () => {
        this.isLoading = false;
        // Show success message
      },
      error: (err) => {
        this.error = 'فشل تغيير كلمة المرور';
        this.isLoading = false;
      }
    });
  }

  setActiveTab(tab: 'schedule' | 'students' | 'profile'): void {
    this.activeTab = tab;
    if (tab === 'students' && this.students.length === 0) {
      this.loadStudents();
    }
  }
  logout(): void {
    this.teacherService.logout().subscribe({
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