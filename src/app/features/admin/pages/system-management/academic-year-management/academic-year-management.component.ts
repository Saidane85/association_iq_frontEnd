import { Component, LOCALE_ID, OnInit } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ToastrService } from "ngx-toastr";
import { AcademicYearService } from "src/app/core/services/academic-year.service";
import { DatePipe } from "@angular/common";

@Component({
  selector: "app-academic-year-management",
  templateUrl: "./academic-year-management.component.html",
  styleUrls: ["./academic-year-management.component.scss"],
  providers: [
    DatePipe,
    { provide: LOCALE_ID, useValue: 'ar' }
  ]
})
export class AcademicYearManagementComponent implements OnInit {
  academicYearForm: FormGroup;
  currentYear: string | null = null;
  loading = false;
  showConfirmation = false;
  formError = "";

  constructor(
    private fb: FormBuilder,
    private academicYearService: AcademicYearService,
    private toastr: ToastrService,
    private datePipe: DatePipe
  ) {
    this.academicYearForm = this.fb.group({
      year: ["", [
        Validators.required,
        Validators.pattern(/^\d{4}-\d{4}$/),
        this.validateYearSequence.bind(this)
      ]]
    });
  }

  ngOnInit(): void {
    this.loadCurrentAcademicYear();
  }

  loadCurrentAcademicYear(): void {
    this.loading = true;
    this.academicYearService.getCurrentAcademicYear().subscribe({
      next: (year) => {
        this.currentYear = year;
        this.loading = false;
        this.academicYearForm.get('year')?.updateValueAndValidity();
      },
      error: (error) => {
        this.toastr.error("فشل تحميل السنة الحالية", "خطأ");
        this.loading = false;
      }
    });
  }

  validateYearSequence(control: any): {[key: string]: any} | null {
    if (!control.value || !this.currentYear) return null;
    
    try {
      const [currentStart] = this.currentYear.split("-").map(Number);
      const [newStart, newEnd] = control.value.split("-").map(Number);
      
      // Validation plus flexible
      if (isNaN(newStart) || isNaN(newEnd)) return { sequence: true };
      if (newEnd !== newStart + 1) return { sequence: true };
      
      return (newStart === currentStart + 1) ? null : { sequence: true };
    } catch {
      return { sequence: true };
    }
  }

  calculateSuggestedDates(): string {
    if (!this.academicYearForm.value.year) return "";
    
    try {
      const [yearStart] = this.academicYearForm.value.year.split("-").map(Number);
      const startDate = new Date(yearStart, 5, 1); // 1 يونيو
      const endDate = new Date(yearStart, 7, 31); // 31 أغسطس
      
      return `${this.datePipe.transform(startDate, 'shortDate')} - ${this.datePipe.transform(endDate, 'shortDate')}`;
    } catch {
      return "تاريخ غير محدد";
    }
  }

  onSubmit(): void {
    if (this.academicYearForm.invalid) {
      this.formError = this.getValidationErrorMessage();
      return;
    }
    this.showConfirmation = true;
  }

  private getValidationErrorMessage(): string {
    const errors = this.academicYearForm.get('year')?.errors;
    if (!errors) return "";
    
    if (errors['required']) return "هذا الحقل مطلوب";
    if (errors['pattern']) return "يجب أن تكون السنة بالصيغة YYYY-YYYY";
    if (errors['sequence']) return "يجب أن تكون السنة التالية مباشرة للسنة الحالية";
    
    return "يجب إدخال سنة صالحة";
  }

  confirmYearCreation(): void {
    this.showConfirmation = false;
    this.loading = true;
    const newYear = this.academicYearForm.value.year;

    this.academicYearService.startNewAcademicYear(newYear).subscribe({
      next: () => {
        this.toastr.success(`تم إنشاء السنة الدراسية ${newYear} بنجاح`, "نجاح");
        this.academicYearForm.reset();
        this.loadCurrentAcademicYear();
      },
      error: (error) => {
        this.formError = error.error?.message || "حدث خطأ أثناء الإنشاء";
        this.toastr.error("فشل إنشاء السنة الجديدة", "خطأ");
        this.loading = false;
      }
    });
  }

  cancelCreation(): void {
    this.showConfirmation = false;
  }
}