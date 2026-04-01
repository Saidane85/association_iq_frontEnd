import { Component,  OnInit } from "@angular/core"

import  { Router } from "@angular/router"
import { finalize } from "rxjs/operators"
import  { TimetableService } from "src/app/core/services/timetable.service"
import  { TimetableStateService } from "src/app/core/services/timetable-state.service"
import  { AcademicYearService } from "src/app/core/services/academic-year.service"
import  { Timetable } from "src/app/core/models/timetable.model"
import { MatSnackBar } from "@angular/material/snack-bar"

interface GenerationStep {
  id: string
  title: string
  description: string
  completed: boolean
  current: boolean
  icon: string
}

@Component({
  selector: "app-timetable-generation",
  templateUrl: "./timetable-generation.component.html",
  styleUrls: ["./timetable-generation.component.scss"],
})
export class TimetableGenerationComponent implements OnInit {
  currentAcademicYear = ""
  isGenerating = false
  generationProgress = 0
  generationMessage = ""
  generatedTimetable: Timetable | null = null

  steps: GenerationStep[] = [
    {
      id: "parameters",
      title: "تكوين المعاملات",
      description: "تحقق من إعدادات القيود لكل فئة",
      completed: false,
      current: true,
      icon: "settings",
    },
    {
      id: "validation",
      title: "التحقق من البيانات",
      description: "التأكد من وجود الفصول والمعلمين والقاعات",
      completed: false,
      current: false,
      icon: "verified",
    },
    {
      id: "generation",
      title: "إنشاء الجدول",
      description: "تشغيل خوارزمية إنشاء الجدول الزمني",
      completed: false,
      current: false,
      icon: "auto_awesome",
    },
    {
      id: "optimization",
      title: "التحسين",
      description: "تحسين الجدول وحل التعارضات",
      completed: false,
      current: false,
      icon: "tune",
    },
    {
      id: "completion",
      title: "الإنجاز",
      description: "حفظ الجدول وجعله متاحاً للاستخدام",
      completed: false,
      current: false,
      icon: "check_circle",
    },
  ]

  constructor(
    private timetableService: TimetableService,
    private timetableState: TimetableStateService,
    private academicYearService: AcademicYearService,
    private snackBar: MatSnackBar,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.loadCurrentAcademicYear()
  }

  loadCurrentAcademicYear(): void {
    this.academicYearService.getCurrentAcademicYear().subscribe({
      next: (year) => {
        this.currentAcademicYear = year || "غير محدد"
        console.log("Current academic year loaded:", this.currentAcademicYear)
      },
      error: (error) => {
        console.error("Failed to load current academic year:", error)
        this.currentAcademicYear = "غير محدد"
        this.showSnackbar("فشل في تحميل السنة الأكاديمية الحالية")
      },
    })
  }

  startGeneration(): void {
    if (!confirm("هل أنت متأكد من إنشاء جدول زمني جديد؟ سيتم استبدال الجدول النشط الحالي.")) {
      return
    }

    this.isGenerating = true
    this.generationProgress = 0
    this.generatedTimetable = null
    this.resetSteps()

    this.simulateGenerationProcess()
  }

  private simulateGenerationProcess(): void {
    let currentStepIndex = 0

    const processStep = () => {
      if (currentStepIndex < this.steps.length) {
        // Mark current step as active
        this.steps.forEach((step, index) => {
          step.current = index === currentStepIndex
          step.completed = index < currentStepIndex
        })

        const currentStep = this.steps[currentStepIndex]
        this.generationMessage = currentStep.description

        // Simulate step processing time
        const stepDuration = 1000 + Math.random() * 2000 // 1-3 seconds per step

        setTimeout(() => {
          // Mark step as completed
          currentStep.completed = true
          currentStep.current = false
          this.generationProgress = ((currentStepIndex + 1) / this.steps.length) * 100

          currentStepIndex++

          if (currentStepIndex < this.steps.length) {
            processStep()
          } else {
            this.completeGeneration()
          }
        }, stepDuration)
      }
    }

    processStep()
  }

  private completeGeneration(): void {
    this.generationMessage = "جاري حفظ الجدول الزمني..."

    // Use the current academic year for generation
    if (!this.currentAcademicYear || this.currentAcademicYear === "غير محدد") {
      this.generationMessage = "لا يمكن إنشاء الجدول - السنة الأكاديمية غير محددة"
      this.isGenerating = false
      this.showSnackbar("فشل في إنشاء الجدول الزمني - السنة الأكاديمية غير محددة")
      this.resetSteps()
      return
    }

    this.timetableService
      .generateTimetableForYear(this.currentAcademicYear)
      .pipe(finalize(() => (this.isGenerating = false)))
      .subscribe({
        next: (timetable) => {
          this.generatedTimetable = timetable
          this.timetableState.setSelectedTimetable(timetable)
          this.generationMessage = "تم إنشاء الجدول الزمني بنجاح!"
          this.showSnackbar("تم إنشاء الجدول الزمني بنجاح!")
        },
        error: (error) => {
          console.error("Generation failed:", error)
          this.generationMessage = "فشل في إنشاء الجدول الزمني"
          this.showSnackbar("فشل في إنشاء الجدول الزمني")
          this.resetSteps()
        },
      })
  }

  private resetSteps(): void {
    this.steps.forEach((step, index) => {
      step.completed = false
      step.current = index === 0
    })
  }

  goToParameters(): void {
    this.router.navigate(["/dashboard/admin/timetables/parameters"])
  }

  goToManagement(): void {
    this.router.navigate(["/dashboard/admin/timetables"])
  }

  viewGeneratedTimetable(): void {
    if (this.generatedTimetable) {
      this.router.navigate(["/dashboard/admin/timetables/view", this.generatedTimetable.id])
    }
  }

  private showSnackbar(message: string, duration = 3000): void {
    this.snackBar.open(message, "إغلاق", { duration })
  }
}
