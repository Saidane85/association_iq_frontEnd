import { Component,  Inject,  OnInit } from "@angular/core"
import {  FormBuilder,  FormGroup, Validators } from "@angular/forms"
import  { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog"
import  { MatSnackBar } from "@angular/material/snack-bar"
import {
   ClassManagementService,
   ClassInfo,
   StudentInClass,
  TransferType,
} from "src/app/core/services/class-management.service"
import { CreateClassDialogComponent } from "../admin-class-form/create-class-dialog.component"

@Component({
  selector: "app-transfer-student-dialog",
  templateUrl: "./transfer-student-dialog.component.html",
  styleUrls: ["./transfer-student-dialog.component.scss"],
})
export class TransferStudentDialogComponent implements OnInit {
  form: FormGroup
  availableClasses: ClassInfo[] = []
  loading = false
  currentStudent: StudentInClass
  TransferType = TransferType

  constructor(
    private fb: FormBuilder,
    private classService: ClassManagementService,
    private dialogRef: MatDialogRef<TransferStudentDialogComponent>,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    @Inject(MAT_DIALOG_DATA) public data: {
      student: StudentInClass
      transferType: TransferType
      currentAcademicYear: string
    },
  ) {
    this.currentStudent = data.student
    this.form = this.fb.group({
      newClassId: [null, Validators.required],
    })
  }

  ngOnInit(): void {
    this.loadAvailableClasses()
  }

  loadAvailableClasses(): void {
    this.loading = true

    console.log("=== TRANSFER DEBUG START ===")
    console.log("Current Student Full Info:", this.currentStudent)
    console.log("Student Category ID:", this.currentStudent.categoryId)
    console.log("Student Category Name:", this.currentStudent.categoryName)
    console.log("Student Level ID:", this.currentStudent.levelId)
    console.log("Student Level Name:", this.currentStudent.levelName)
    console.log("Student Class ID:", this.currentStudent.classId)
    console.log("Student Class Name:", this.currentStudent.className)
    console.log("Transfer Type:", this.data.transferType)
    console.log("=== CALLING API WITH CONTEXT ===")

    // 🔥 CRITICAL FIX: Pass the category and class context to backend
    this.classService
      .getAvailableClassesForTransferWithContext(
        this.currentStudent.id,
        this.data.transferType,
        this.currentStudent.categoryId, // Tell backend which category we're working with
        this.currentStudent.classId, // Tell backend which class we're working with
      )
      .subscribe({
        next: (response) => {
          console.log("=== API RESPONSE ===")
          console.log("Full API Response:", response)
          console.log("Available Classes from Backend:", response.availableClasses)
          console.log("Suggestion:", response.suggestion)

          // Trust the backend completely now
          this.availableClasses = (response.availableClasses || []).filter((c) => {
            const genderCompatible = this.isGenderCompatible(c.genre)
            console.log(
              `Final filter - Class ${c.name}: categoryId=${c.categoryId}, genderCompatible=${genderCompatible}`,
            )
            return genderCompatible
          })

          console.log("=== FINAL RESULT ===")
          console.log("Final available classes:", this.availableClasses)
          console.log(
            "Classes by category:",
            this.availableClasses.reduce(
              (acc, c) => {
                acc[c.categoryId] = (acc[c.categoryId] || 0) + 1
                return acc
              },
              {} as Record<number, number>,
            ),
          )
          console.log("=== TRANSFER DEBUG END ===")

          if (this.availableClasses.length === 0) {
            this.showArabicSuggestion(response.suggestion || "NO_CLASSES")
          }
          this.loading = false
        },
        error: (err) => {
          console.error("=== API ERROR ===", err)
          this.snackBar.open("فشل تحميل الفصول", "إغلاق", { duration: 3000 })
          this.loading = false
        },
      })
  }

  private isGenderCompatible(classGenre: string | undefined): boolean {
    const studentGenre = this.currentStudent.genre

    console.log(
      `Gender check - Student: ${studentGenre}, Class: ${classGenre}, IsAdult: ${this.currentStudent.isAdult}`,
    )

    if (!studentGenre) return true
    if (classGenre === "MIXED" || !classGenre) return true
    if (this.currentStudent.isAdult) {
      return classGenre === "MIXED" || classGenre === studentGenre
    }
    return true
  }

  private showArabicSuggestion(suggestion: string): void {
    let message = ""
    switch (suggestion) {
      case "NO_CURRENT_CLASS":
        message = "الطالب غير مسجل في أي فصل حالياً"
        break
      case "NO_CLASSES":
        message =
          this.data.transferType === TransferType.WITHIN_LEVEL
            ? "لا توجد فصول متاحة في نفس المستوى والتخصص"
            : "لا توجد فصول متاحة في المستوى الأعلى"
        break
      case "CREATE_NEW_CLASS":
        message = "لا توجد فصول متاحة، يرجى إنشاء فصل جديد"
        break
      case "NO_HIGHER_LEVELS":
        message = "لا توجد مستويات أعلى في هذا التخصص"
        break
      case "GENDER_RESTRICTION":
        message = "لا توجد فصول متوافقة مع جنس الطالب"
        break
      default:
        message = "لا توجد فصول متاحة"
    }

    console.log("Showing suggestion:", suggestion, "Message:", message)
    this.snackBar.open(message, "إغلاق", { duration: 5000 })
  }

  submit(): void {
    if (this.form.valid && !this.loading) {
      this.loading = true
      const newClassId = this.form.value.newClassId

      console.log("Submitting transfer:", {
        studentId: this.currentStudent.id,
        newClassId,
        transferType: this.data.transferType,
      })

      const request =
        this.data.transferType === TransferType.WITHIN_LEVEL
          ? this.classService.transferWithinLevel(this.currentStudent.id, newClassId)
          : this.classService.elevateStudent(this.currentStudent.id, newClassId)

      request.subscribe({
        next: () => {
          console.log("Transfer successful")
          this.snackBar.open(
            this.data.transferType === TransferType.WITHIN_LEVEL ? "تم نقل الطالب بنجاح" : "تم ترقية الطالب بنجاح",
            "إغلاق",
            { duration: 3000 },
          )
          this.dialogRef.close(true)
          this.loading = false
        },
        error: (err) => {
          console.error("Transfer error:", err)
          const message =
            err.error?.message ||
            (this.data.transferType === TransferType.WITHIN_LEVEL ? "خطأ في نقل الطالب" : "خطأ في ترقية الطالب")
          this.snackBar.open(message, "إغلاق", { duration: 3000 })
          this.dialogRef.close({ error: message })
          this.loading = false
        },
      })
    }
  }

  cancel(): void {
    this.dialogRef.close()
  }

  getGenreLabel(genre: string | null): string {
    switch (genre) {
      case "HOMME":
        return "ذكور"
      case "FEMME":
        return "إناث"
      case "MIXED":
        return "مختلط"
      default:
        return "مختلط"
    }
  }

  openCreateClassDialog(): void {
    const dialogRef = this.dialog.open(CreateClassDialogComponent, {
      width: "500px",
      direction: "rtl",
      data: {
        levelId: this.currentStudent.levelId,
        categoryId: this.currentStudent.categoryId,
      },
    })

    dialogRef.afterClosed().subscribe((created: any) => {
      if (created) {
        console.log("New class created, reloading available classes")
        this.loadAvailableClasses()
      }
    })
  }
}
