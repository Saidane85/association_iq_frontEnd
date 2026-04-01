import { Component, OnInit } from "@angular/core"
import { AbstractControl, FormBuilder, FormGroup, Validators } from "@angular/forms"
import { MatSnackBar } from "@angular/material/snack-bar"
import { DomSanitizer } from "@angular/platform-browser"
import { Category } from "src/app/core/models/category.models"
import { Genre } from "src/app/core/models/enums"
import { AdminService } from "src/app/core/services/admin.service"
import { CategoryService } from "src/app/core/services/category.service"

@Component({
  selector: "app-admin-candidate-register",
  templateUrl: "./admin-candidate-register.component.html",
  styleUrls: ["./admin-candidate-register.component.scss"],
})
export class AdminCandidateRegisterComponent implements OnInit {
  registerForm!: FormGroup
  isLoading = false
  error: string | null = null
  categories: Category[] = []
  isAdult = false
  isNonTechSavvy = false
  maxDate = new Date() // Today's date
  credentialsPrintableHtml = ""
  showCredentials = false

  // Genre enum for the template
  genreEnum = Genre

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService,
    private categoryService: CategoryService,
    private snackBar: MatSnackBar,
    private sanitizer: DomSanitizer,
  ) {
    this.createForm()
  }

  ngOnInit(): void {
    this.loadCategories()
  }

  createForm(): void {
    this.registerForm = this.fb.group({
      nom: ["", [Validators.required]],
      prenom: ["", [Validators.required]],
      email: ["", [Validators.required, Validators.email]],
      telephone: ["", [Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits
      adresse: [""],
    dateNaissance: ["", [Validators.required, this.minAgeValidator(18)]], // 18+ validation
      genre: [""],
         cin: ["", [Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits

      categoryIds: [[], [Validators.required]],
      additionalNotes: [""],
      
    })

    // Listen to date of birth changes to update adult status
    this.registerForm.get("dateNaissance")?.valueChanges.subscribe((date) => {
      if (date) {
        this.checkAdultStatus(date)
      }
    })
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

private calculateAge(birthDate: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.categories = data
      },
      error: (err) => {
        this.snackBar.open("فشل في تحميل الفئات", "إغلاق", {
          duration: 3000,
          horizontalPosition: "center",
          verticalPosition: "bottom",
        })
        console.error("Error loading categories:", err)

        // Provide mock categories in case of error
        this.categories = [
          { id: 1, libelle: "المبتدئين", ageMin: 5, active: true },
          { id: 2, libelle: "المتوسطين", ageMin: 8, active: true },
          { id: 3, libelle: "المتقدمين", ageMin: 12, active: true },
        ]
      },
    })
  }

 checkAdultStatus(birthDate: Date): void {
  const age = this.calculateAge(new Date(birthDate));
  this.isAdult = age >= 18;

  // Update validators based on adult status
  if (this.isAdult) {
    this.registerForm.get("genre")?.setValidators([Validators.required]);
    this.registerForm.get("cin")?.setValidators([
      Validators.required,
      Validators.pattern(/^[0-9]{8}$/) // 8 digits required for adults
    ]);
  } else {
    this.registerForm.get("genre")?.clearValidators();
    this.registerForm.get("cin")?.clearValidators();
  }

  this.registerForm.get("genre")?.updateValueAndValidity();
  this.registerForm.get("cin")?.updateValueAndValidity();
}

  onSubmit(): void {
    if (this.registerForm.invalid) {
      // Mark all fields as touched to trigger validation messages
      Object.keys(this.registerForm.controls).forEach((key) => {
        this.registerForm.get(key)?.markAsTouched()
      })
      return
    }

    this.isLoading = true
    this.error = null
    this.showCredentials = false

    // Prepare the request data
    const formData = { ...this.registerForm.value }
    // Add the calculated adult status
    formData.adult = this.isAdult

    this.adminService.registerCandidate(formData).subscribe({
      next: (response) => {
        this.isLoading = false
        this.snackBar.open("تم تسجيل المترشح بنجاح!", "إغلاق", {
          duration: 5000,
          horizontalPosition: "center",
          verticalPosition: "bottom",
        })

        // Store the printable HTML from the backend
        this.credentialsPrintableHtml = response.printableHtml ?? ""
        this.showCredentials = true

        // Reset form
        this.registerForm.reset()
        this.registerForm.get("categoryIds")?.setValue([])
      },
      error: (err) => {
        this.isLoading = false
        this.error = err.message || "حدث خطأ أثناء التسجيل"
        this.snackBar.open(this.error ?? "حدث خطأ أثناء التسجيل", "إغلاق", {
          duration: 5000,
          horizontalPosition: "center",
          verticalPosition: "bottom",
        })
      },
    })
  }
}
