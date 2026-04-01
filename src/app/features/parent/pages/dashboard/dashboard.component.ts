import { Component, type OnInit } from "@angular/core"
import { CommonModule } from "@angular/common"
import { FormsModule, ReactiveFormsModule, FormBuilder, type FormGroup, Validators } from "@angular/forms"
import { Router } from "@angular/router"
import { DayTranslatePipe } from "src/app/shared/pipes/day-translate.pipe"
import { AuthService } from "src/app/core/services/auth.service"
import { RegistrationService } from "src/app/core/services/registration.service"
import { CategoryService } from "src/app/core/services/category.service"
import { ParentService } from "src/app/core/services/parent.service"
import type {
  CandidateDTO,
  ClassResult,
  SessionDTO,
  ProcessedChildResults,
  ParentScheduleResponseDTO,
  ChildWithScheduleDTO,
} from "src/app/core/services/parent.service"
import type { ChildRegistrationRequest } from "src/app/core/models/auth.models"
import { FamilyStatus, MedicalCondition } from "src/app/core/models/enums"
import { catchError, finalize, tap } from "rxjs/operators"
import { AcademicYearService, type RegistrationConfig } from "src/app/core/services/academic-year.service"
import { of } from "rxjs"

interface User {
  id: number
  prenom: string | null
  nom: string | null
  email: string | null
  telephone: string | null
  dateNaissance: string | null
  status: string | null
  adresse?: string | null
}

interface ScheduleItem extends SessionDTO {
  classId: number
  childId?: number
  time?: string
  childFirstName?: string
  childLastName?: string
  childClassName?: string
}

@Component({
  selector: "app-parent-dashboard",
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, DayTranslatePipe],
  providers: [AuthService, RegistrationService, CategoryService, ParentService, AcademicYearService],
  templateUrl: "./dashboard.component.html",
  styleUrls: ["./dashboard.component.scss"],
})
export class DashboardComponent implements OnInit {
  activeTab = "add-child"
  tabs = [
    { id: "add-child", label: "تسجيل طفل جديد" },
    { id: "my-children", label: "أطفالي" },
    { id: "children-results", label: "نتائج الأطفال" },
    { id: "children-schedule", label: "جدول الأطفال" },
    { id: "account", label: "حسابي" },
  ]

  accountSubTab = "profile"
  user: User = {
    id: 0,
    prenom: null,
    nom: null,
    email: null,
    telephone: null,
    dateNaissance: null,
    status: null,
  }
  profileForm: FormGroup
  isEditingProfile = false
  updatingProfile = false
  currentPassword = ""
  newPassword = ""
  confirmPassword = ""
  changingPassword = false
  childForm: FormGroup
  isLoading = false
  errorMessage: string | null = null
  successMessage: string | null = null
  categories: any[] = []
  minChildAge = 6
  maxChildAge = 18
  minDate: Date
  maxDate: Date
  familyStatusEnum = FamilyStatus
  medicalConditionEnum = MedicalCondition
  children: CandidateDTO[] = []
  editingChild: CandidateDTO | null = null
  childEditForm: FormGroup
  classResults: ClassResult[] = []
  filteredClassResults: ClassResult[] = []
  resultFilter = "all"
  availableAcademicYears: string[] = []
  selectedAcademicYear = ""
  selectedChildId: string | null = null
  schedule: ScheduleItem[] = []
  filteredSchedule: ScheduleItem[] = []
  scheduleMessage: string | null = null
  stats: any[] = []
  loadingResults = false
  loadingSchedule = false
  loadingChildren = false
  registrationConfig: RegistrationConfig | null = null
  isRegistrationActive = false

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private registrationService: RegistrationService,
    private categoryService: CategoryService,
    private parentService: ParentService,
    private academicYearService: AcademicYearService,
    private router: Router,
  ) {
    const today = new Date()
    this.minDate = new Date(today.getFullYear() - this.maxChildAge, today.getMonth(), today.getDate())
    this.maxDate = new Date(today.getFullYear() - this.minChildAge, today.getMonth(), today.getDate())

    this.childForm = this.fb.group({
      nom: ["", [Validators.required]],
      prenom: ["", [Validators.required]],
      dateNaissance: ["", [Validators.required]],
      categoryIds: [[], [Validators.required]],
      familyStatus: [FamilyStatus.NORMAL, [Validators.required]],
      medicalConditions: [MedicalCondition.NONE],
      additionalNotes: [""],
    })

    this.profileForm = this.fb.group({
      prenom: [""],
      nom: [""],
      email: ["", [Validators.email]],
      telephone: [""],
      adresse: [""],
      dateNaissance: [""],
    })

    this.childEditForm = this.fb.group({
      firstName: ["", [Validators.required]],
      lastName: ["", [Validators.required]],
      email: ["", [Validators.email]],
      telephone: [""],
      adresse: [""],
      dateNaissance: [""],
    })
  }

  // ADDED: Safe getter for selected child
  get selectedChild(): CandidateDTO | null {
    if (!this.selectedChildId || this.selectedChildId === "all") {
      return null
    }
    return this.children.find((c) => c.id === Number(this.selectedChildId)) || null
  }

  ngOnInit(): void {
    const user = this.authService.currentUserValue
    if (user && user.role === "PARENT") {
      this.loadData()
    } else {
      console.error("Invalid user or role")
      this.router.navigate(["/auth/login"])
    }
  }

  loadData(): void {
    this.authService.getUserProfile().subscribe({
      next: (user) => {
        this.user = {
          id: user.id || 0,
          prenom: user.prenom ?? null,
          nom: user.nom ?? null,
          email: user.email ?? null,
          telephone: user.telephone ?? null,
          dateNaissance: user.dateNaissance ?? null,
          status: user.status ?? null,
        }
        this.profileForm.patchValue(this.user)
        this.updateStats()

        // Load registration config
        this.loadRegistrationConfig()
      },
      error: () => this.router.navigate(["/auth/login"]),
    })

    this.isLoading = true

    // Use getActiveCategories instead of getCategories
    this.categoryService
      .getActiveCategories()
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (categories) => {
          this.categories = categories
          if (categories.length === 0) {
            this.errorMessage = "لا توجد فئات نشطة متاحة للتسجيل"
          }
        },
        error: (err) => {
          console.error("Error loading categories:", err)
          this.errorMessage = "فشل تحميل الفئات المتاحة"
        },
      })

    this.loadChildren()
    this.loadResults()
    this.loadSchedule()
  }

  private loadRegistrationConfig(): void {
    this.academicYearService.getRegistrationConfig().subscribe({
      next: (config) => {
        this.registrationConfig = config
        this.isRegistrationActive = config.registrationActive && config.withinRegistrationPeriod

        if (!this.isRegistrationActive) {
          this.errorMessage = "فترة التسجيل مغلقة حالياً"
        }
      },
      error: (err) => {
        console.error("Error loading registration config:", err)
        this.errorMessage = "لا يمكن التحقق من حالة التسجيل"
      },
    })
  }

  // ENHANCED: Load children from backend with better data structure
  loadChildren(): void {
    this.loadingChildren = true
    this.parentService
      .getChildren()
      .pipe(
        tap((response) => {
          // Transform children to include all necessary matching fields
          this.children = response.map((child) => ({
            ...child,
            classId: child.classId || this.extractClassIdFromClassName(child.className),
            // Ensure we have clean string values for matching
            className: child.className?.trim(),
            levelName: child.levelName?.trim(),
            categoryName: child.categoryName?.trim(),
          }))

          console.log(
            "Children loaded with enhanced data:",
            this.children.map((c) => ({
              id: c.id,
              name: `${c.firstName} ${c.lastName}`,
              className: c.className,
              levelName: c.levelName,
              categoryName: c.categoryName,
              classId: c.classId,
            })),
          )
        }),
        catchError((error) => {
          console.error("Error loading children:", error)
          return of([])
        }),
        finalize(() => {
          this.loadingChildren = false
          // Reload schedule after children are loaded to ensure proper mapping
          if (this.children.length > 0) {
            this.loadSchedule()
          }
        }),
      )
      .subscribe()
  }

  private extractClassIdFromClassName(className?: string): number | undefined {
    if (!className) return undefined
    // Extract numeric ID from class names like "صنف1.1" → 1
    const match = className.match(/(\d+)/)
    return match ? Number.parseInt(match[1]) : undefined
  }

  private extractAcademicYears(results: ProcessedChildResults): string[] {
    const years = new Set<string>()
    results.byChild.forEach((childData) => {
      childData.classResults.forEach((classResult) => {
        years.add(classResult.academicYear)
      })
    })
    return Array.from(years).sort().reverse()
  }

  // REAL DATA: Load results from backend
  loadResults(academicYear?: string): void {
    this.loadingResults = true
    this.parentService.getChildrenResults(academicYear).subscribe({
      next: (processedResults) => {
        console.log("Processed results:", processedResults)

        // Convert processed results to the format expected by the UI
        this.classResults = []
        processedResults.byChild.forEach((childData) => {
          this.classResults.push(...childData.classResults)
        })

        this.filteredClassResults = [...this.classResults]
        this.availableAcademicYears = [...new Set(this.classResults.map((cr) => cr.academicYear))]

        if (this.availableAcademicYears.length > 0 && !this.selectedAcademicYear) {
          this.selectedAcademicYear = this.availableAcademicYears[0]
        }

        this.loadingResults = false
        this.updateStats()
        console.log("Final class results:", this.classResults)
      },
      error: (err) => {
        console.error("Error loading results:", err)
        this.loadingResults = false
        this.updateStats()
      },
    })
  }

  // ENHANCED: Load schedule using new backend endpoint
loadSchedule(): void {
  this.parentService.getChildrenWithSchedules().subscribe({
    next: (response) => {
      const allSessions: ScheduleItem[] = [];

      response.children.forEach(child => {
        child.sessions.forEach(session => {
          // Ensure all identifying fields are set
          const enhancedSession: ScheduleItem = {
            ...session,
            childId: child.childId,
            studentId: child.childId, // Double mapping
            childFirstName: child.firstName,
            childLastName: child.lastName,
            childClassName: child.className,
            time: `${session.timeSlotStartTime} - ${session.timeSlotEndTime}`
          };
          allSessions.push(enhancedSession);
        });
      });

      this.schedule = allSessions;
      this.filterSchedule(); // Apply current filter
    }
  });
}
// Dans dashboard.component.ts
filterSchedule(): void {
  console.log("Filtering schedule for childId:", this.selectedChildId);

  if (!this.selectedChildId || this.selectedChildId === "all") {
    this.filteredSchedule = [...this.schedule];
    console.log("Showing all sessions:", this.filteredSchedule.length);
    return;
  }

  const childId = Number(this.selectedChildId);
  console.log("Looking for child:", childId);

  // Enhanced filtering - check multiple possible fields
  this.filteredSchedule = this.schedule.filter(session => {
    const matches = 
      session.childId === childId || 
      session.studentId === childId ||
      (session.childFirstName && session.childLastName && 
       this.children.some(c => 
         c.id === childId &&
         c.firstName === session.childFirstName && 
         c.lastName === session.childLastName
       ));

    if (matches) {
      console.log("Matching session:", {
        id: session.id,
        className: session.className,
        day: session.day,
        childId: session.childId,
        studentId: session.studentId
      });
    }

    return matches;
  });

  console.log("Filtered sessions count:", this.filteredSchedule.length);
}
  // LEGACY: Keep for backward compatibility
  private findChildIdBySession(session: SessionDTO): number | undefined {
    // 1. Try direct studentId first (if backend provides it)
    if (session.studentId) {
      console.log("Direct studentId found:", session.studentId)
      return session.studentId
    }

    // 2. Try to match by class name
    if (session.className) {
      const matchingChild = this.children.find((child) => {
        if (!child.className) return false

        const childClassName = child.className.toLowerCase().trim()
        const sessionClassName = session.className.toLowerCase().trim()

        return sessionClassName.includes(childClassName) || childClassName.includes(sessionClassName)
      })

      if (matchingChild) {
        console.log("Child found by class name match:", {
          childId: matchingChild.id,
          childClassName: matchingChild.className,
          sessionClassName: session.className,
        })
        return matchingChild.id
      }
    }

    console.warn("No matching child found for session:", {
      sessionId: session.id,
      className: session.className,
      availableChildren: this.children.map((c) => ({
        id: c.id,
        name: `${c.firstName} ${c.lastName}`,
        className: c.className,
        classId: c.classId,
      })),
    })

    return undefined
  }

  // Add a method to refresh schedule with a different timetable if needed
  refreshScheduleWithTimetable(timetableId: number): void {
    this.loadingSchedule = true
    this.scheduleMessage = null

    this.parentService.getChildrenScheduleById(timetableId).subscribe({
      next: (response) => {
        if (response.message) {
          this.scheduleMessage = response.message
        }

        this.schedule = response.schedule.map((session) => ({
          ...session,
          childId: this.findChildIdBySession(session),
          time: `${session.timeSlotStartTime} - ${session.timeSlotEndTime}`,
          subject: session.className,
          teacher: session.teacherNameAr || session.teacherName,
          room: session.roomName,
        }))

        this.filteredSchedule = [...this.schedule]
        this.loadingSchedule = false
        this.filterSchedule()

        if (this.schedule.length === 0 && !this.scheduleMessage) {
          this.scheduleMessage = "لا توجد دروس مجدولة لهذا الجدول الزمني"
        }
      },
      error: (err) => {
        console.error("Error refreshing schedule:", err)
        this.scheduleMessage = "فشل في تحديث الجدول الزمني"
        this.loadingSchedule = false
      },
    })
  }

  // Enhanced debug method
  debugScheduleMatching(): void {
    console.log("=== COMPREHENSIVE SCHEDULE DEBUG ===")

    console.log("=== CHILDREN DATA ===")
    this.children.forEach((child, index) => {
      console.log(`Child ${index}:`, {
        id: child.id,
        name: `${child.firstName} ${child.lastName}`,
        className: child.className,
        levelName: child.levelName,
        categoryName: child.categoryName,
        classId: child.classId,
      })
    })

    console.log("=== SCHEDULE DATA ===")
    this.schedule.forEach((session, index) => {
      console.log(`Session ${index}:`, {
        id: session.id,
        childId: session.childId,
        studentId: session.studentId,
        className: session.className,
        teacherName: session.teacherName || session.teacherNameAr,
        roomName: session.roomName,
        day: session.day,
        timeSlot: `${session.timeSlotStartTime} - ${session.timeSlotEndTime}`,
        childFirstName: session.childFirstName,
        childLastName: session.childLastName,
        childClassName: session.childClassName,
      })
    })

    console.log("=== CURRENT FILTER STATE ===")
    console.log("selectedChildId:", this.selectedChildId, "type:", typeof this.selectedChildId)
    console.log("filteredSchedule count:", this.filteredSchedule.length)
    console.log("scheduleMessage:", this.scheduleMessage)

    console.log("=== DATA MATCHING ANALYSIS ===")
    if (this.selectedChildId && this.selectedChildId !== "all") {
      const targetChildId = Number(this.selectedChildId)
      console.log("Target child ID:", targetChildId)

      // Check if any sessions have matching IDs
      const sessionsWithChildId = this.schedule.filter((s) => s.childId === targetChildId)
      const sessionsWithStudentId = this.schedule.filter((s) => s.studentId === targetChildId)

      console.log("Sessions with matching childId:", sessionsWithChildId.length)
      console.log("Sessions with matching studentId:", sessionsWithStudentId.length)

      // Check for potential ID mismatches
      const uniqueChildIds = [...new Set(this.schedule.map((s) => s.childId).filter((id) => id !== undefined))]
      const uniqueStudentIds = [...new Set(this.schedule.map((s) => s.studentId).filter((id) => id !== undefined))]

      console.log("Unique childIds in sessions:", uniqueChildIds)
      console.log("Unique studentIds in sessions:", uniqueStudentIds)
      console.log(
        "Available child IDs:",
        this.children.map((c) => c.id),
      )
    }

    console.log("=== BACKEND RESPONSE ANALYSIS ===")
    // This will help us see what the backend is actually sending
    this.parentService.getChildrenWithSchedules().subscribe((response) => {
      console.log("Raw backend response:", response)
      response.children.forEach((child, index) => {
        console.log(`Backend Child ${index}:`, {
          childId: child.childId,
          name: `${child.firstName} ${child.lastName}`,
          sessionsCount: child.sessions.length,
          sessions: child.sessions.map((s) => ({
            id: s.id,
            className: s.className,
            day: s.day,
            studentId: s.studentId,
          })),
        })
      })
    })
  }

  private updateStats(): void {
    const totalScore = this.classResults.reduce((sum, result) => sum + (result.averageScore || 0), 0)
    const totalClasses = this.classResults.length
    const passedClasses = this.classResults.filter((result) => result.juryDecision?.decision === "PASS").length

    this.stats = [
      { label: "عدد الأطفال", value: this.children.length },
      { label: "عدد الفصول", value: totalClasses },
      { label: "الفصول الناجحة", value: passedClasses },
      { label: "دروس هذا الأسبوع", value: this.schedule.length },
    ]
  }

  validateAge(): boolean {
    const birthDate = this.childForm.get("dateNaissance")?.value
    if (!birthDate) return true

    const today = new Date()
    const birth = new Date(birthDate)
    const age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      return age - 1 >= this.minChildAge && age - 1 <= this.maxChildAge
    }

    return age >= this.minChildAge && age <= this.maxChildAge
  }

  onSubmitChild(): void {
    // Check if registration is active
    if (!this.isRegistrationActive) {
      this.errorMessage = "فترة التسجيل مغلقة حالياً"
      return
    }

    if (this.childForm.invalid || !this.validateAge()) {
      this.errorMessage = "يرجى ملء جميع الحقول المطلوبة بشكل صحيح"
      return
    }

    this.isLoading = true
    this.errorMessage = null
    this.successMessage = null

    this.authService.getUserProfile().subscribe({
      next: (user) => {
        if (!user || !user.id || user.id === 0) {
          this.errorMessage = "يجب تسجيل الدخول كوالد لتسجيل طفل"
          this.isLoading = false
          return
        }

        const formData = this.childForm.value
        const childData: ChildRegistrationRequest = {
          nom: formData.nom,
          prenom: formData.prenom,
          dateNaissance: formData.dateNaissance,
          categoryIds: formData.categoryIds,
          familyStatus: formData.familyStatus,
          medicalConditions: formData.medicalConditions,
          additionalNotes: formData.additionalNotes,
        }

        this.registrationService
          .registerChild(user.id, childData)
          .pipe(finalize(() => (this.isLoading = false)))
          .subscribe({
            next: () => {
this.successMessage = `
  تم تسجيل الطفل بنجاح!
  
  سيستلم البريد الإلكتروني التالي معلومات الدخول:
  
  ${user.email}

  سيحتوي البريد على:

   اسم المستخدم
    
    تعليمات الاستخدام
  </ul>
`;              this.childForm.reset()
              this.childForm.patchValue({
                familyStatus: FamilyStatus.NORMAL,
                medicalConditions: MedicalCondition.NONE,
              })

              // Reload children list
              this.loadChildren()

              setTimeout(() => {
                this.activeTab = "my-children"
              }, 2000)
            },
            error: (err) => {
              this.errorMessage = err.error?.message || "فشل تسجيل الطفل"
            },
          })
      },
      error: (err) => {
        this.errorMessage = "فشل جلب ملف الوالد"
        this.isLoading = false
      },
    })
  }

  resetForm(): void {
    this.childForm.reset()
    this.childForm.patchValue({
      familyStatus: FamilyStatus.NORMAL,
      medicalConditions: MedicalCondition.NONE,
    })
    this.errorMessage = null
    this.successMessage = null
  }

  startEditingChild(child: CandidateDTO): void {
    this.editingChild = child
    this.childEditForm.patchValue({
      firstName: child.firstName,
      lastName: child.lastName,
      email: child.email,
      telephone: child.telephone,
      adresse: child.adresse,
      dateNaissance: child.dateNaissance,
    })
  }

  saveChildProfile(child: CandidateDTO): void {
    if (this.childEditForm.invalid) return

    // TODO: Implement real child profile update
    setTimeout(() => {
      const updatedChild = { ...child, ...this.childEditForm.value }
      this.children = this.children.map((c) => (c.id === child.id ? updatedChild : c))
      this.editingChild = null
      alert("تم تحديث ملف الطفل بنجاح")
    }, 1500)
  }

  cancelEditingChild(): void {
    this.editingChild = null
  }

  changeChildPassword(child: CandidateDTO): void {
    // TODO: Implement real child password change
    setTimeout(() => {
      alert(`تم تغيير كلمة المرور لـ ${child.firstName} ${child.lastName} بنجاح`)
    }, 50)
  }

  filterResults(): void {
    let results = [...this.classResults]

    if (this.selectedChildId) {
      results = results.filter((result) => result.childId === Number(this.selectedChildId))
    }

    if (this.selectedAcademicYear) {
      results = results.filter((result) => result.academicYear === this.selectedAcademicYear)
    }

    this.filteredClassResults = results
  }

  getAppreciation(score: number): string {
    if (score >= 90) return "ممتاز"
    if (score >= 80) return "جيد جداً"
    if (score >= 70) return "جيد"
    if (score >= 60) return "مقبول"
    if (score >= 10) return "متوسط"
    return "ضعيف"
  }

  startEditingProfile(): void {
    this.isEditingProfile = true
    this.profileForm.patchValue(this.user)
  }

  cancelEditingProfile(): void {
    this.isEditingProfile = false
  }

  saveProfile(): void {
    this.updatingProfile = true
    setTimeout(() => {
      this.user = { ...this.user, ...this.profileForm.value }
      this.isEditingProfile = false
      this.updatingProfile = false
      alert("تم تحديث الملف الشخصي بنجاح")
    }, 1000)
  }

  canChangePassword(): boolean {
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
      if (this.newPassword !== this.confirmPassword) {
        alert("كلمة المرور الجديدة وتأكيدها غير متطابقين")
      } else if (this.newPassword.length < 8) {
        alert("كلمة المرور يجب أن تكون 8 أحرف على الأقل")
      }
      return
    }

    this.changingPassword = true
    setTimeout(() => {
      this.changingPassword = false
      this.currentPassword = ""
      this.newPassword = ""
      this.confirmPassword = ""
      alert("تم تغيير كلمة المرور بنجاح")
    }, 1500)
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.router.navigate(["/auth/login"], { queryParams: { logout: "true" } })
      },
      error: (err) => {
        console.error("Logout error:", err)
        this.router.navigate(["/auth/login"], { queryParams: { logout: "true", error: "logout-failed" } })
        alert("حدث خطأ أثناء تسجيل الخروج")
      },
    })
  }
}
