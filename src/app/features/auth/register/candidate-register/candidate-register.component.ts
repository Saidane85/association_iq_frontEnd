import { Component, OnInit } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { RegistrationService } from "../../../../core/services/registration.service";
import { CategoryService } from "../../../../core/services/category.service";
import { Genre, MedicalCondition } from "../../../../core/models/enums";
import { finalize } from "rxjs/operators";
import { AcademicYearService } from "src/app/core/services/academic-year.service";
import { MatSnackBar } from "@angular/material/snack-bar";

@Component({
  selector: "app-candidate-register",
  templateUrl: "./candidate-register.component.html",
  styleUrls: ["./candidate-register.component.scss"],
})
export class CandidateRegisterComponent implements OnInit {
  registerForm: FormGroup;
  isLoading = false;
  error: string | null = null;
  showPassword = false;
  categories: any[] = [];
  minAdultAge = 18;
  maxDate = new Date();
  minDate = new Date();

  registrationOpen = true;
  registrationMessage: string | null = null;
  registrationEndDate: string | null = null;

  genreEnum = Genre;
  medicalConditionEnum = MedicalCondition;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private registrationService: RegistrationService,
    private categoryService: CategoryService,
    private academicYearService: AcademicYearService,
    private snackBar: MatSnackBar
  ) {
    this.registerForm = this.fb.group({
      nom: ["", [Validators.required]],
      prenom: ["", [Validators.required]],
      email: ["", [Validators.required, Validators.email]],
      username: ["", [Validators.required]],
      password: ["", [Validators.required, Validators.minLength(6)]],
      telephone: ["", [Validators.pattern(/^\d{8}$/)]],
      adresse: [""],
      dateNaissance: ["", [Validators.required]],
      genre: ["", [Validators.required]],
      cin: ["", [Validators.pattern(/^\d{8}$/)]],
      categoryIds: [[], [Validators.required]],
      medicalConditions: ["NONE"],
      additionalNotes: [""],
    });

    // Set minDate to 100 years ago to allow earlier dates
    const today = new Date();
    this.minDate = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());

    // Validate age and CIN dynamically
    this.registerForm.get("dateNaissance")?.valueChanges.subscribe((date) => {
      if (date) {
        const birthDate = new Date(date);
        const today = new Date();
        const age = this.calculateAge(birthDate, today);

        const cinControl = this.registerForm.get("cin");
        if (age >= this.minAdultAge) {
          cinControl?.setValidators([Validators.required, Validators.pattern(/^\d{8}$/)]);
        } else {
          cinControl?.clearValidators();
          cinControl?.setValidators([Validators.pattern(/^\d{8}$/)]); // Optional but must be 8 digits if provided
        }
        cinControl?.updateValueAndValidity();

        // Enforce 18+ age requirement
        if (age < this.minAdultAge) {
          this.registerForm.get("dateNaissance")?.setErrors({ underage: true });
        } else {
          const errors = this.registerForm.get("dateNaissance")?.errors;
          if (errors && errors["underage"]) {
            delete errors["underage"];
            this.registerForm.get("dateNaissance")?.setErrors(Object.keys(errors).length ? errors : null);
          }
        }
      }
    });
  }

  ngOnInit(): void {
    this.loadRegistrationConfig();
    this.loadCategories();
  }

  private loadRegistrationConfig(): void {
    this.isLoading = true;
    this.academicYearService
      .getRegistrationConfig()
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (config) => {
          this.registrationOpen = config.registrationActive || config.withinRegistrationPeriod;
          this.registrationEndDate = config.registrationEndDate;

          if (this.registrationOpen && this.registrationEndDate) {
            this.registrationMessage = `فترة التسجيل مفتوحة حتى ${this.registrationEndDate}`;
          } else {
            this.registrationMessage = "فترة التسجيل مغلقة حالياً";
          }
        },
        error: (err) => {
          console.error("Error loading registration config", err);
          this.showErrorSnackBar("حدث خطأ أثناء تحميل إعدادات التسجيل");
        },
      });
  }

  loadCategories(): void {
    this.isLoading = true;
    this.categoryService.getActiveCategories().pipe(finalize(() => (this.isLoading = false))).subscribe({
      next: (categories) => {
        this.categories = categories;
        if (categories.length === 0) {
          this.error = "لا توجد فئات نشطة متاحة حالياً";
          this.showErrorSnackBar(this.error);
        }
      },
      error: (err) => {
        console.error("Error loading categories:", {
          status: err.status,
          statusText: err.statusText,
          message: err.message,
          error: err.error,
        });
        let errorMessage = "فشل تحميل الفئات. يرجى المحاولة مرة أخرى.";
        if (err.status === 500) {
          errorMessage = "خطأ في الخادم أثناء تحميل الفئات. يرجى التواصل مع الإدارة.";
        } else if (err.status === 403) {
          errorMessage = "غير مصرح لك بتحميل الفئات. يرجى تسجيل الدخول.";
        } else if (err.status === 0) {
          errorMessage = "فشل الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت.";
        }
        this.error = errorMessage;
        this.showErrorSnackBar(errorMessage);
      },
    });
  }

  calculateAge(birthDate: Date, currentDate: Date): number {
    let age = currentDate.getFullYear() - birthDate.getFullYear();
    const monthDiff = currentDate.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && currentDate.getDate() < birthDate.getDate())) {
      age--;
    }

    return age;
  }

  isAdult(): boolean {
    const birthDate = this.registerForm.get("dateNaissance")?.value;
    if (!birthDate) return false;

    const today = new Date();
    const birth = new Date(birthDate);
    return this.calculateAge(birth, today) >= this.minAdultAge;
  }

  onSubmit(): void {
    if (!this.registrationOpen) {
      this.showErrorSnackBar("فترة التسجيل مغلقة حالياً. يرجى التواصل مع الإدارة.");
      return;
    }

    if (this.registerForm.valid) {
      this.isLoading = true;
      this.error = null;

      const formValue = {
        ...this.registerForm.value,
        adult: this.isAdult(),
      };

      this.registrationService.registerCandidate(formValue).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.router.navigate(["/auth/login"], {
            queryParams: { registered: "true" },
          });
        },
        error: (err) => {
          this.isLoading = false;
          this.error = err.message || "حدث خطأ أثناء التسجيل";
          this.showErrorSnackBar(this.error || "حدث خطأ أثناء التسجيل");
        },
      });
    } else {
      this.showErrorSnackBar("يرجى ملء جميع الحقول المطلوبة بشكل صحيح");
    }
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  private showErrorSnackBar(message: string): void {
    this.snackBar.open(message, "إغلاق", {
      duration: 5000,
      panelClass: ["error-snackbar"],
      horizontalPosition: "center",
      verticalPosition: "top",
    });
  }
}