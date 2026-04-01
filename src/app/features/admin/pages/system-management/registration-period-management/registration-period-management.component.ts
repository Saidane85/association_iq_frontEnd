import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorResponse } from '@angular/common/http';
import { AcademicYearService, RegistrationConfig } from 'src/app/core/services/academic-year.service';
import { registerLocaleData } from '@angular/common';
import localeAr from '@angular/common/locales/ar';

@Component({
  selector: 'app-registration-period-management',
  templateUrl: './registration-period-management.component.html',
  styleUrls: ['./registration-period-management.scss'],
})
export class RegistrationPeriodManagementComponent implements OnInit {
  today = new Date();
  isLoading = false;
  periodForm: FormGroup;
  extendForm: FormGroup;
  registrationConfig: RegistrationConfig | null = null;

  constructor(
    private academicYearService: AcademicYearService,
    private fb: FormBuilder,
    private snackBar: MatSnackBar
  ) {
    registerLocaleData(localeAr, 'ar');
    this.periodForm = this.fb.group({
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
    });

    this.extendForm = this.fb.group({
      newEndDate: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadConfig();
  }

  loadConfig(): void {
    this.isLoading = true;
    this.academicYearService.getRegistrationConfig().subscribe({
      next: (response: RegistrationConfig) => {
        console.log('Raw API response:', response); // Debug log
        this.registrationConfig = response;
        const startDate = this.parseDate(response.registrationStartDate);
        const endDate = this.parseDate(response.registrationEndDate);

        if (!startDate || !endDate) {
          console.warn('Date parsing issue:', {
            startDate: response.registrationStartDate,
            endDate: response.registrationEndDate,
          });
        }

        this.periodForm.patchValue({ startDate, endDate });

        if (endDate && this.isDateInPast(endDate)) {
          const futureDate = new Date();
          futureDate.setMonth(futureDate.getMonth() + 1);
          this.extendForm.patchValue({ newEndDate: futureDate });
        }

        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        console.error('Error loading config:', error);
        this.showError('فشل في تحميل إعدادات التسجيل: ' + (error.error?.error || error.message));
        this.isLoading = false;
      },
    });
  }

  updatePeriod(): void {
    if (this.periodForm.invalid) {
      this.showError('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    const { startDate, endDate } = this.periodForm.value;

    if (this.isDateInPast(startDate)) {
      this.showError('لا يمكن أن يكون تاريخ البداية في الماضي');
      return;
    }

    if (endDate <= startDate) {
      this.showError('يجب أن يكون تاريخ النهاية بعد تاريخ البداية');
      return;
    }

    this.isLoading = true;
    const startDateStr = this.formatDateForBackend(startDate);
    const endDateStr = this.formatDateForBackend(endDate);

    this.academicYearService.configureRegistrationPeriod(startDateStr, endDateStr, true).subscribe({
      next: () => {
        this.snackBar.open('تم تحديث فترة التسجيل بنجاح', 'إغلاق', { duration: 3000 });
        this.loadConfig();
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.showError('فشل في تحديث فترة التسجيل: ' + (error.error?.error || error.message));
        this.isLoading = false;
      },
    });
  }

  extendPeriod(): void {
    if (this.extendForm.invalid || !this.registrationConfig) {
      this.showError('يرجى تحديد تاريخ نهاية صحيح');
      return;
    }

    const { newEndDate } = this.extendForm.value;

    if (this.isDateInPast(newEndDate)) {
      this.showError('يجب أن يكون تاريخ النهاية الجديد في المستقبل');
      return;
    }

    if (this.registrationConfig.registrationStartDate) {
      const startDate = this.parseDate(this.registrationConfig.registrationStartDate);
      if (startDate && newEndDate <= startDate) {
        this.showError('يجب أن يكون تاريخ النهاية الجديد بعد تاريخ البداية');
        return;
      }
    }

    const daysUntilEnd = this.getDaysUntilDate(newEndDate);
    if (daysUntilEnd < 7) {
      const confirmShort = confirm(`تاريخ النهاية قريب جدًا (${daysUntilEnd} أيام). هل تريد المتابعة؟`);
      if (!confirmShort) return;
    }

    this.isLoading = true;
    const currentStartDate = this.registrationConfig.registrationStartDate
      ? this.formatDateForBackend(this.parseDate(this.registrationConfig.registrationStartDate) || new Date())
      : this.formatDateForBackend(new Date());
    const newEndDateStr = this.formatDateForBackend(newEndDate);

    this.academicYearService.configureRegistrationPeriod(currentStartDate, newEndDateStr, true).subscribe({
      next: () => {
        this.snackBar.open('تم تمديد فترة التسجيل بنجاح', 'إغلاق', { duration: 3000 });
        this.loadConfig();
        this.isLoading = false;
      },
      error: (error: HttpErrorResponse) => {
        this.showError('فشلك في تمديد فترة التسجيل: ' + (error.error?.error || error.message));
        this.isLoading = false;
      },
    });
  }

  isDateInPast(date: string | Date | null | undefined): boolean {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = this.parseDate(date);
    if (!checkDate) return false;
    checkDate.setHours(0, 0, 0, 0);
    return checkDate < today;
  }

  private getDaysUntilDate(date: Date): number {
    const today = new Date();
    const targetDate = new Date(date);
    const diffTime = targetDate.getTime() - today.getTime();
    return Math.ceil(diffTime / (1000 * 3600 * 24));
  }

  private formatDateForBackend(date: Date): string {
    if (!date) return '';
    const dateObj = date instanceof Date ? date : new Date(date);
    if (isNaN(dateObj.getTime())) return '';
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private parseDate(date: string | Date | null | undefined): Date | null {
    if (!date) return null;
    if (date instanceof Date) {
      if (isNaN(date.getTime())) {
        console.warn('Invalid date object:', date);
        return null;
      }
      return date;
    }
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) {
      console.warn('Invalid date format:', date);
      return null;
    }
    return parsed;
  }

  private showError(message: string): void {
    this.snackBar.open(message, 'إغلاق', { duration: 4000 });
  }

  getDayName(date: string | null | undefined): string {
    if (!date) return '';
    const parsed = this.parseDate(date);
    if (!parsed) return 'غير صالح';
    return parsed.toLocaleDateString('ar', { weekday: 'long' });
  }
}