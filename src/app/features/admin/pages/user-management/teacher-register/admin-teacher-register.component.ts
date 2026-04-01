import { Component, OnInit } from "@angular/core";
import { MatSnackBar } from "@angular/material/snack-bar";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
import { AdminService } from "src/app/core/services/admin.service";
import { CredentialsResponseDTO } from "src/app/core/models/registration.models";
import { Genre, TypeProf } from "src/app/core/models/enums";
import { FormBuilder, FormGroup, Validators, AbstractControl } from "@angular/forms";

@Component({
  selector: "app-teacher-register",
  templateUrl: "./admin-teacher-register.component.html",
  styleUrls: ["./admin-teacher-register.component.scss"],
})
export class AdminTeacherRegisterComponent implements OnInit {
  registerForm!: FormGroup;
  isLoading = false;
  error: string | null = null;
  maxDate = new Date();
  emailSent = false;
  credentialsHtml: SafeHtml | null = null;
  showCredentials = false;
  
  minTeacherAge = 18;
  
  teacherTypes = [
    { value: TypeProf.PRINCIPAL, label: "أساسي" },
    { value: TypeProf.REMPLACANT, label: "بديل" },
  ];

  educationalLevels = [
    { value: "PRIMARY", label: "مستوى ابتدائي" },
    { value: "SECONDARY", label: "مستوى ثانوي" },
    { value: "UNIVERSITY", label: "مستوى جامعي" }
  ];

  genreEnum = Genre;
  typeProfEnum = TypeProf;

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService,
    private snackBar: MatSnackBar,
    private sanitizer: DomSanitizer,
  ) {
    this.createForm();
  }

  ngOnInit(): void {}

  createForm(): void {
    this.registerForm = this.fb.group({
      nom: ["", [Validators.required]],
      prenom: ["", [Validators.required]],
      email: ["", [Validators.required, Validators.email]],
      telephone: ["", [Validators.required, Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits
      adresse: [""],
      dateNaissance: ["", [Validators.required, this.minAgeValidator(this.minTeacherAge)]], // 18+ validation
      genre: ["", [Validators.required]],
      cin: ["", [Validators.required, Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits
      typeProf: ["", [Validators.required]],
      certificat: [""],
      educationalLevel: ["", [Validators.required]],
      additionalNotes: [""],
    });
    
    this.registerForm.get('dateNaissance')?.valueChanges.subscribe(value => {
      if (value) {
        const isAdult = this.checkTeacherAge(new Date(value));
        if (!isAdult) {
          this.showSnackBar(`يجب أن يكون عمر المعلم ${this.minTeacherAge} سنة على الأقل`, "إغلاق");
        }
      }
    });
  }

  // Age validator
  private minAgeValidator(minAge: number) {
    return (control: AbstractControl): { [key: string]: any } | null => {
      if (!control.value) return null;
      const birthDate = new Date(control.value);
      const age = this.calculateAge(birthDate);
      return age >= minAge ? null : { minAge: { requiredAge: minAge, actualAge: age } };
    };
  }

  // Age calculation
  private calculateAge(birthDate: Date): number {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }

  checkTeacherAge(birthDate: Date): boolean {
    return this.calculateAge(birthDate) >= this.minTeacherAge;
  }

  private showSnackBar(message: string, action: string, duration: number = 5000): void {
    this.snackBar.open(message, action, {
      duration,
      horizontalPosition: "center",
      verticalPosition: "bottom",
    });
  }

  onSubmit(): void {
    if (this.registerForm.invalid) {
      Object.keys(this.registerForm.controls).forEach(key => {
        this.registerForm.get(key)?.markAsTouched();
      });
      return;
    }
    
    const birthDate = this.registerForm.get('dateNaissance')?.value;
    if (birthDate && !this.checkTeacherAge(new Date(birthDate))) {
      this.showSnackBar(`يجب أن يكون عمر المعلم ${this.minTeacherAge} سنة على الأقل`, "إغلاق");
      return;
    }

    this.isLoading = true;
    this.error = null;
    this.showCredentials = false;
    this.emailSent = false;

    const formData = { ...this.registerForm.value };

    this.adminService.registerTeacher(formData).subscribe({
      next: (response: CredentialsResponseDTO) => {
        this.isLoading = false;

        if (response.printableHtml) {
          this.credentialsHtml = this.sanitizer.bypassSecurityTrustHtml(response.printableHtml);
          this.showCredentials = true;
          this.showSnackBar("تم تسجيل المعلم بنجاح!", "إغلاق");
        } else {
          this.emailSent = true;
          this.showSnackBar("تم تسجيل المعلم بنجاح! تم إرسال بريد إلكتروني لتعيين كلمة المرور.", "إغلاق");
        }
      },
      error: (err) => {
        this.isLoading = false;
        let errorMessage = "حدث خطأ أثناء التسجيل";

        if (err.status === 400 || err.status === 500) {
          if (err.error && err.error.message) {
            errorMessage = this.translateErrorMessage(err.error.message);
          } else if (err.error && err.error.errors) {
            errorMessage = this.handleValidationErrors(err.error.errors);
          }
        } else if (err.status === 0) {
          errorMessage = "تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت";
        }

        this.error = errorMessage;
        this.showSnackBar(errorMessage, "إغلاق");
      },
    });
  }

  private translateErrorMessage(message: string): string {
    const errorMessages: {[key: string]: string} = {
      "Email already in use": "البريد الإلكتروني مسجل مسبقاً",
      "CIN is required for teachers": "رقم البطاقة الوطنية مطلوب",
      "Genre is required for teachers": "يجب تحديد الجنس",
      "Teacher type is required": "نوع المعلم مطلوب",
      "Date of birth is required": "تاريخ الميلاد مطلوب",
      "Invalid email format": "صيغة البريد الإلكتروني غير صالحة",
      "First name is required": "الاسم الأول مطلوب",
      "Last name is required": "الاسم الأخير مطلوب",
      "Certificat is required": "الشهادة مطلوبة"
    };

    return errorMessages[message] || message;
  }

  private handleValidationErrors(errors: any): string {
    const errorMessages = [];
    
    if (errors.email) {
      errorMessages.push("بريد إلكتروني غير صالح");
    }
    
    if (errors.cin) {
      errorMessages.push("رقم البطاقة الوطنية يجب أن يكون 8 أرقام");
    }
    
    if (errors.dateNaissance) {
      errorMessages.push("يجب أن يكون عمر المعلم 18 سنة على الأقل");
    }
    
    if (errors.telephone) {
      errorMessages.push("رقم الهاتف يجب أن يكون 8 أرقام");
    }

    return errorMessages.length > 0 
      ? errorMessages.join("، ") 
      : "بيانات غير صالحة. يرجى التحقق من المدخلات";
  }

  resetForm(): void {
    this.registerForm.reset();
    this.showCredentials = false;
    this.emailSent = false;
    this.error = null;
  }
}