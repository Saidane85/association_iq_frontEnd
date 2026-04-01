import { Component, type OnInit } from "@angular/core"
import { CommonModule } from "@angular/common"
import { FormsModule } from "@angular/forms"
import  { Router } from "@angular/router"
import { DatePipe } from "@angular/common"

import  { AuthService } from "src/app/core/services/auth.service"
import  { StudentService, ChildResultDTO } from "src/app/core/services/student.service"
import { DayTranslatePipe } from "../../../../shared/pipes/day-translate.pipe"
import  { UserDTO } from "src/app/core/models/user.models"

interface ScheduleItem {
  id: number
  day: string
  time: string
  subject: string
  teacher: string
  room: string
  level: string
}

interface ExamResult {
  id: number
  score: number
  status: string
  examTypeName: string
  className: string
  academicYear: string
  recordedAt: string
  scale: number 
}

interface JuryDecision {
  decision: string
  comments?: string

}

interface ClassResult {
  id: number
  className: string
  categoryName?: string
  academicYear: string
  examResults: ExamResult[]
  juryDecision?: JuryDecision
  averageScore?: number
}

@Component({
  selector: "app-student-dashboard",
  standalone: true,
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
  imports: [CommonModule, FormsModule, DayTranslatePipe, DatePipe],
})
export class DashboardComponent implements OnInit {
  // Main tabs
  activeTab = "schedule"

  // Account sub-tabs
  accountSubTab = "profile"

  // User data - now using UserDTO
  user: UserDTO = {} as UserDTO

  // Profile editing
  isEditingProfile = false
  profileForm: any = {}

  // Password change
  currentPassword = ""
  newPassword = ""
  confirmPassword = ""
  changingPassword = false

  // Schedule data
  schedule: ScheduleItem[] = []
  levels: string[] = []
  scheduleMessage: string | null = null

  // Results data
  classResults: ClassResult[] = []
  filteredClassResults: ClassResult[] = []
  availableAcademicYears: string[] = []
  selectedAcademicYear = ""
  loadingResults = false

  // Stats
  stats: any[] = []

  // Loading states
  loadingSchedule = false
  updatingProfile = false

  constructor(
    private studentService: StudentService,
    private authService: AuthService,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const user = this.authService.currentUserValue
    if (user && user.role === "CANDIDATE") {
      this.loadData()
    } else {
      console.error("Invalid user or role")
      this.router.navigate(["/auth/login"])
    }
  }

  loadData(): void {
    this.studentService.getStudentData().subscribe({
      next: (data) => {
        this.user = data.user
        this.initializeProfileForm()
        this.loadSchedule()
        this.loadResults()
      },
      error: (err) => {
        console.error("Error loading user data:", err)
        this.router.navigate(["/auth/login"])
      },
    })
  }

  // FIXED: Initialize profile form with all fields including username
  initializeProfileForm(): void {
    this.profileForm = {
      username: this.user.username || "",
      prenom: this.user.prenom || "",
      nom: this.user.nom || "",
      email: this.user.email || "",
      telephone: this.user.telephone || "",
      adresse: this.user.adresse || "",
      dateNaissance: this.formatDateForInput(this.user.dateNaissance ?? null) || "",
      cin: this.user.cin || "",
      medicalConditions: this.user.medicalConditions || "",
      additionalNotes: this.user.additionalNotes || "",
    }
  }

  // FIXED: Format date for HTML input (yyyy-MM-dd)
  formatDateForInput(dateValue: string | Date | null): string {
    if (!dateValue) return ""

    try {
      let date: Date

      if (typeof dateValue === "string") {
        // If it's already in yyyy-MM-dd format, return as is
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
          return dateValue
        }
        date = new Date(dateValue)
      } else {
        date = dateValue
      }

      if (!isNaN(date.getTime())) {
        return date.toISOString().split("T")[0]
      }

      return ""
    } catch (error) {
      console.error("Error formatting date for input:", error)
      return ""
    }
  }

  // FIXED: Format date for display (DD/MM/YYYY)
  formatDisplayDate(dateValue: string | Date | null): string {
    if (!dateValue) return ""

    try {
      let date: Date

      if (typeof dateValue === "string") {
        date = new Date(dateValue)
      } else {
        date = dateValue
      }

      if (!isNaN(date.getTime())) {
        const day = date.getDate().toString().padStart(2, "0")
        const month = (date.getMonth() + 1).toString().padStart(2, "0")
        const year = date.getFullYear()
        return `${day}/${month}/${year}`
      }

      return ""
    } catch (error) {
      console.error("Error formatting date for display:", error)
      return ""
    }
  }

  loadSchedule(): void {
    this.loadingSchedule = true
    this.studentService.getSchedule().subscribe({
      next: (data) => {
        this.schedule = data.schedule || []
        this.levels = data.levels || []
        this.scheduleMessage = data.message
        this.loadingSchedule = false
      },
      error: (err) => {
        console.error("Error loading schedule:", err)
        this.scheduleMessage = "حدث خطأ في تحميل الجدول الزمني"
        this.loadingSchedule = false
      },
    })
  }

  loadResults(academicYear?: string): void {
    this.loadingResults = true
    this.studentService.getResults(academicYear).subscribe({
      next: (results) => {
        this.processResults(results)
        this.loadingResults = false
        this.updateStats()
      },
      error: (err) => {
        console.error("Error fetching results:", err)
        this.loadingResults = false
        this.updateStats()
      },
    })
  }

private processResults(results: ChildResultDTO[]): void {
  const resultsByClass = new Map<string, ClassResult>();

  results.forEach((result) => {
    const classKey = `${result.className || result.categoryName || "عام"}_${result.academicYear}`;

    if (!resultsByClass.has(classKey)) {
      resultsByClass.set(classKey, {
        id: resultsByClass.size + 1,
        className: result.className || result.categoryName || "عام",
        categoryName: result.categoryName,
        academicYear: result.academicYear,
        examResults: [],
        juryDecision: undefined,
        averageScore: 0,
      });
    }

    const classResult = resultsByClass.get(classKey)!;

    switch (result.type) {
      case "EXAM_RESULT":
        if (result.status === "APPROVED") {
          classResult.examResults.push({
            id: result.id,
            score: result.score || 0,
            status: result.status || "",
            examTypeName: result.examTypeName || "امتحان",
            className: result.className || "",
            academicYear: result.academicYear,
            recordedAt: result.recordedAt || "",
            scale: result.scale || 20
          });
        }
        break;

      case "JURY_DECISION":
        classResult.juryDecision = {
          decision: result.decision || "",
          comments: result.comments
          // Removed totalScore and scale
        };
        break;
    }
  });

  // Calculate averages for exams only
  resultsByClass.forEach((classResult) => {
    if (classResult.examResults.length > 0) {
      const total = classResult.examResults.reduce((sum, exam) => {
        return sum + (exam.scale === 20 ? exam.score * 5 : exam.score);
      }, 0);
      classResult.averageScore = total / classResult.examResults.length;
    }
  });

  this.classResults = Array.from(resultsByClass.values());
  this.filteredClassResults = [...this.classResults];
  this.availableAcademicYears = [...new Set(results.map((r) => r.academicYear))];
}
  private updateStats(): void {
    let totalScore = 0
    let totalClasses = 0
    let passedClasses = 0

    this.classResults.forEach((classResult) => {
      if (classResult.averageScore !== undefined) {
        totalScore += classResult.averageScore
        totalClasses++
      }
      if (classResult.juryDecision?.decision === "PASS") {
        passedClasses++
      }
    })

    const averageScore = totalClasses > 0 ? (totalScore / totalClasses).toFixed(1) + "/100" : "غير متوفر"

    this.stats = [
      { label: "عدد الفصول", value: totalClasses },
      { label: "عدد الفصول الناجحة", value: passedClasses },
      { label: "المعدل العام", value: averageScore },
      { label: "المستويات الناجحة", value: `${passedClasses}/${totalClasses}` },
    ]
  }

  filterResults(): void {
    if (!this.selectedAcademicYear) {
      this.filteredClassResults = [...this.classResults]
      return
    }

    this.filteredClassResults = this.classResults.filter((result) => result.academicYear === this.selectedAcademicYear)
  }

  // Profile management methods
  startEditingProfile(): void {
    if (!this.canEditProfile()) {
      alert("لا يمكن تعديل الملف الشخصي للطلاب القاصرين")
      return
    }
    this.isEditingProfile = true
  }

  cancelEditingProfile(): void {
    this.isEditingProfile = false
    this.initializeProfileForm()
  }

  // FIXED: Save profile with better error handling
  saveProfile(): void {
    if (!this.canEditProfile()) {
      alert("لا يمكن تعديل الملف الشخصي للطلاب القاصرين")
      return
    }

    console.log("Saving profile with data:", this.profileForm) // Debug log

    this.updatingProfile = true
    this.studentService.updateProfile(this.profileForm).subscribe({
      next: (updatedUser) => {
        this.user = updatedUser
        this.updatingProfile = false
        this.isEditingProfile = false
        alert("تم تحديث الملف الشخصي بنجاح")
      },
      error: (err) => {
        console.error("Error updating profile:", err)
        this.updatingProfile = false

        let errorMessage = "حدث خطأ في تحديث الملف الشخصي"

        if (err.status === 403) {
          errorMessage = "لا يمكن تعديل الملف الشخصي للطلاب القاصرين"
        } else if (err.status === 400) {
          errorMessage = "البيانات المدخلة غير صحيحة"
        } else if (err.error && typeof err.error === "string") {
          errorMessage = err.error
        }

        alert(errorMessage)
      },
    })
  }

  canEditProfile(): boolean {
    return this.user.adult === true
  }

  canChangePassword(): boolean {
    if (!this.user.adult) {
      return false
    }

    return !!(
      this.currentPassword &&
      this.newPassword &&
      this.confirmPassword &&
      this.newPassword === this.confirmPassword &&
      this.newPassword.length >= 8
    )
  }

  changePassword(): void {
    if (!this.canChangePassword()) {
      if (!this.user.adult) {
        alert("لا يمكن للطلاب القاصرين تغيير كلمة المرور")
      } else if (this.newPassword !== this.confirmPassword) {
        alert("كلمة المرور الجديدة وتأكيدها غير متطابقين")
      } else if (this.newPassword.length < 8) {
        alert("كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل")
      }
      return
    }

    this.changingPassword = true
    this.studentService.changePassword(this.currentPassword, this.newPassword).subscribe({
      next: () => {
        this.changingPassword = false
        this.currentPassword = ""
        this.newPassword = ""
        this.confirmPassword = ""
        alert("تم تغيير كلمة المرور بنجاح")
      },
      error: (err) => {
        console.error("Error changing password:", err)
        this.changingPassword = false
        if (err.status === 403) {
          alert("لا يمكن للطلاب القاصرين تغيير كلمة المرور")
        } else {
          alert("حدث خطأ في تغيير كلمة المرور")
        }
      },
    })
  }

getAppreciation(score: number, scale: number = 20): string {
  // Convert to 20 scale if needed
  const normalizedScore = scale === 100 ? score / 5 : score;
  
  if (normalizedScore >= 18) return "ممتاز"
  if (normalizedScore >= 16) return "جيد جداً"
  if (normalizedScore >= 14) return "جيد"
  if (normalizedScore >= 12) return "مقبول"
  if (normalizedScore >= 10) return "ناجح"
  return "راسب"
}
formatScore(score: number | undefined, scale: number = 20): string {
  if (score === undefined || score === null) return '';
  
  if (scale === 20) {
    return `${score * 5}/100`;
  }
  return `${score}/${scale}`;
}
  getDayInArabic(day: string): string {
    const dayMap: { [key: string]: string } = {
      MONDAY: "الاثنين",
      TUESDAY: "الثلاثاء",
      WEDNESDAY: "الأربعاء",
      THURSDAY: "الخميس",
      FRIDAY: "الجمعة",
      SATURDAY: "السبت",
      SUNDAY: "الأحد",
    }
    return dayMap[day] || day
  }

  formatTime(time: string): string {
    if (!time) return ""
    return time.substring(0, 5)
  }

  logout(): void {
    this.studentService.logout().subscribe({
      next: () => {
        this.authService.logout()
        this.router.navigate(["/auth/login"], { queryParams: { logout: "true" } })
      },
      error: (err) => {
        console.error("Logout error:", err)
        this.authService.logout()
        this.router.navigate(["/auth/login"], { queryParams: { logout: "true", error: "logout-failed" } })
        alert("حدث خطأ أثناء تسجيل الخروج، لكن تم مسح الجلسة المحلية")
      },
    })
  }

  tabs = [
    { id: "schedule", label: "جدولي الدراسي" },
    { id: "results", label: "نتائجي" },
    { id: "account", label: "حسابي" },
  ]

  accountTabs = [
    { id: "profile", label: "الملف الشخصي" },
    { id: "password", label: "كلمة المرور" },
  ]
}
