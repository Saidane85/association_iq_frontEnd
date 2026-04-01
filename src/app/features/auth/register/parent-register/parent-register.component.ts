import { Component, OnInit } from "@angular/core";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { Router } from "@angular/router";
import { finalize } from "rxjs/operators";
import { RegistrationService } from "../../../../core/services/registration.service";
import { RegistrationRequest } from "../../../../core/models/auth.models";
import { Genre } from "../../../../core/models/enums";
import { AcademicYearService } from "src/app/core/services/academic-year.service";
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: "app-parent-register",
  templateUrl: "./parent-register.component.html",
  styleUrls: ["./parent-register.component.scss"],
})
export class ParentRegisterComponent implements OnInit {
  registerForm: FormGroup;
  isLoading = false;
  error: string | null = null;
  showPassword = false;
  minParentAge = 18;
  maxDate = new Date();

  registrationOpen = true;
  registrationMessage: string | null = null;
  registrationEndDate: string | null = null;

  genreEnum = Genre;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private registrationService: RegistrationService,
    private academicYearService: AcademicYearService,
    private snackBar: MatSnackBar
  ) {
    this.registerForm = this.fb.group({
      nom: ["", [Validators.required]],
      prenom: ["", [Validators.required]],
      email: ["", [Validators.required, Validators.email]],
      username: ["", [Validators.required]],
      password: ["", [Validators.required, Validators.minLength(6)]],
      telephone: ["", [Validators.required]],
      adresse: ["", [Validators.required]],
      dateNaissance: ["", [Validators.required]],
      genre: ["", [Validators.required]],
      cin: ["", [Validators.required]],
    });
  }

  ngOnInit(): void {
    this.loadRegistrationConfig();
  }

  private loadRegistrationConfig(): void {
    this.isLoading = true;
    this.academicYearService.getRegistrationConfig()
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (config) => {
          this.registrationOpen = config.registrationActive || config.withinRegistrationPeriod;
          this.registrationEndDate = config.registrationEndDate;
          
          if (this.registrationOpen && this.registrationEndDate) {
            this.registrationMessage = `فترة التسجيل مفتوحة حتى ${this.registrationEndDate}`;
          } else {
            this.registrationMessage = 'فترة التسجيل مغلقة حالياً';
          }
        },
        error: (err) => {
          console.error("Error loading registration config", err);
          const errorMessage = 'حدث خطأ أثناء تحميل إعدادات التسجيل';
          this.error = errorMessage;
          this.showErrorSnackBar(errorMessage);
        },
      });
  }

  onSubmit(): void {
    if (!this.registrationOpen) {
      const errorMessage = "فترة التسجيل مغلقة حالياً. يرجى التواصل مع الإدارة.";
      this.error = errorMessage;
      this.showErrorSnackBar(errorMessage);
      return;
    }

    if (this.registerForm.valid) {
      this.isLoading = true;
      this.error = null;

      const parentData: RegistrationRequest = {
        nom: this.registerForm.value.nom,
        prenom: this.registerForm.value.prenom,
        email: this.registerForm.value.email,
        username: this.registerForm.value.username,
        password: this.registerForm.value.password,
        telephone: this.registerForm.value.telephone,
        adresse: this.registerForm.value.adresse,
        dateNaissance: this.registerForm.value.dateNaissance,
        genre: this.registerForm.value.genre,
        cin: this.registerForm.value.cin,
        adult: true,
        categoryIds: [],
      };

      this.registrationService.registerParent(parentData).subscribe({
        next: (response) => {
          this.isLoading = false;
          this.router.navigate(["/auth/login"], {
            queryParams: { registered: "true" },
          });
        },
        error: (err) => {
          this.isLoading = false;
          const errorMessage = err.message || "حدث خطأ أثناء التسجيل";
          this.error = errorMessage;
          this.showErrorSnackBar(errorMessage);
        },
      });
    } else {
      this.markFormGroupTouched(this.registerForm);
      const errorMessage = "يرجى ملء جميع الحقول المطلوبة بشكل صحيح";
      this.error = errorMessage;
      this.showErrorSnackBar(errorMessage);
    }
  }

  private showErrorSnackBar(message: string): void {
    this.snackBar.open(message, 'إغلاق', {
      duration: 5000,
      panelClass: ['error-snackbar'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }

  markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach((control) => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }
}