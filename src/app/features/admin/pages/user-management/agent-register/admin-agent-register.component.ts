import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AdminService } from 'src/app/core/services/admin.service';
import { CredentialsResponseDTO } from 'src/app/core/models/registration.models';
import { Genre } from 'src/app/core/models/enums';
import { HttpErrorResponse } from '@angular/common/http';
import { retry, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

@Component({
  selector: 'app-admin-agent-register',
  templateUrl: './admin-agent-register.component.html',
  styleUrls: ['./admin-agent-register.component.scss'],
})
export class AdminAgentRegisterComponent implements OnInit {
  registerForm!: FormGroup;
  isLoading = false;
  error: string | null = null;
  maxDate = new Date();
  emailSent = false;
  credentialsHtml: SafeHtml | null = null;
  showCredentials = false;
  minAgentAge = 18;
  genreEnum = Genre;
  private lastErrorMessage: string | null = null;

  private readonly errorMessages: { [key: string]: string } = {
    'Email already in use': 'البريد الإلكتروني مسجل مسبقاً',
    'CIN is required for agents': 'رقم البطاقة الوطنية مطلوب',
    'Genre is required for agents': 'يجب تحديد الجنس',
    default: 'حدث خطأ أثناء التسجيل',
    network: 'تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت',
  };

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService,
    private snackBar: MatSnackBar,
    private sanitizer: DomSanitizer
  ) {
    this.createForm();
  }

  ngOnInit(): void {}

  private createForm(): void {
    this.registerForm = this.fb.group({
      nom: ['', [Validators.required]],
      prenom: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
      adresse: [''],
      dateNaissance: ['', [Validators.required, this.minAgeValidator(this.minAgentAge)]],
      genre: ['', [Validators.required]],
         cin: ["", [Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits
      customPosition: [''],
      additionalNotes: [''],
    });
  }

private minAgeValidator(minAge: number) {
  return (control: AbstractControl): { [key: string]: any } | null => {
    if (!control.value) {
      return null;
    }
    const birthDate = new Date(control.value);
    const age = this.calculateAge(birthDate);
    
    if (age < minAge) {
      return { 
        minAge: { 
          requiredAge: minAge, 
          actualAge: age 
        } 
      };
    }
    return null;
  };
}

  private checkAgentAge(birthDate: Date): boolean {
    return this.calculateAge(birthDate) >= this.minAgentAge;
  }

 private calculateAge(birthDate: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  // If birthday hasn't occurred yet this year, subtract 1
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

  onSubmit(): void {
    if (this.registerForm.invalid) {
      Object.keys(this.registerForm.controls).forEach((key) => {
        this.registerForm.get(key)?.markAsTouched();
      });
      this.showError('الرجاء ملء جميع الحقول المطلوبة بشكل صحيح', 'validation');
      return;
    }

    this.isLoading = true;
    this.error = null;
    this.showCredentials = false;
    this.emailSent = false;

    const formData = { ...this.registerForm.value };

    if (formData.position === 'OTHER' && formData.customPosition) {
      formData.position = formData.customPosition;
    }
    delete formData.customPosition;

    this.adminService
      .registerAgent(formData)
      .pipe(
        retry(2),
        catchError((err: HttpErrorResponse) => {
          this.handleError(err);
          return throwError(err);
        })
      )
      .subscribe({
        next: (response: CredentialsResponseDTO) => this.handleSuccess(response),
      });
  }

  private handleSuccess(response: CredentialsResponseDTO): void {
    this.isLoading = false;

    if (response.printableHtml) {
      this.credentialsHtml = this.sanitizer.bypassSecurityTrustHtml(response.printableHtml || '');
      this.showCredentials = true;
      this.showSuccess('تم تسجيل الوكيل بنجاح!');
    } else {
      this.emailSent = true;
      this.showSuccess('تم تسجيل الوكيل بنجاح! تم إرسال بريد إلكتروني لتعيين كلمة المرور.');
    }
  }

  private handleError(err: HttpErrorResponse): void {
    this.isLoading = false;
    const { message, type } = this.getErrorMessage(err);
    this.error = message;
    this.showError(message, type);

    console.error('Registration error:', {
      status: err.status,
      error: err.error,
      message: err.message,
    });
  }

  private getErrorMessage(err: HttpErrorResponse): { message: string; type: 'validation' | 'network' | 'server' } {
    if (err.status === 0) {
      return { message: this.errorMessages['network'], type: 'network' };
    }

    const error = err.error;
    if (typeof error === 'string' && this.errorMessages[error]) {
      return { message: this.errorMessages[error], type: 'validation' };
    }
    if (error?.message && this.errorMessages[error.message]) {
      return { message: this.errorMessages[error.message], type: 'validation' };
    }
    if (Array.isArray(error?.errors)) {
      return { message: error.errors.join(', '), type: 'validation' };
    }
    return { message: this.errorMessages['default'], type: 'server' };
  }

  private showError(message: string, errorType: 'validation' | 'network' | 'server' = 'server'): void {
    if (this.lastErrorMessage === message) {
      return;
    }
    this.lastErrorMessage = message;

    const snackBarRef = this.snackBar.open(message, errorType === 'network' ? 'إعادة المحاولة' : 'إغلاق', {
      duration: errorType === 'network' ? 10000 : 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [errorType === 'validation' ? 'error-snackbar' : 'critical-snackbar'],
    });

    snackBarRef.afterOpened().subscribe(() => {
      const snackBarContainer = document.querySelector('.mat-snack-bar-container');
      if (snackBarContainer) {
        (snackBarContainer as HTMLElement).focus();
      }
    });

    snackBarRef.afterDismissed().subscribe(() => {
      this.lastErrorMessage = null;
    });

    if (errorType === 'validation') {
      this.highlightInvalidFields(message);
    } else if (errorType === 'network') {
      snackBarRef.onAction().subscribe(() => this.onSubmit());
    }
  }

  private highlightInvalidFields(message: string): void {
    if (message.includes('البريد الإلكتروني')) {
      this.registerForm.get('email')?.markAsTouched();
      this.registerForm.get('email')?.setErrors({ invalid: true });
    } else if (message.includes('رقم البطاقة الوطنية')) {
      this.registerForm.get('cin')?.markAsTouched();
      this.registerForm.get('cin')?.setErrors({ invalid: true });
    } else if (message.includes('الجنس')) {
      this.registerForm.get('genre')?.markAsTouched();
      this.registerForm.get('genre')?.setErrors({ invalid: true });
    }
  }

  private showSuccess(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: ['success-snackbar'],
    });
  }

  resetForm(): void {
    this.registerForm.reset();
    this.showCredentials = false;
    this.emailSent = false;
    this.error = null;
    this.lastErrorMessage = null;
  }
}