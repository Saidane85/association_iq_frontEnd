import { Component, OnInit } from "@angular/core"
import { AbstractControl, FormArray, FormBuilder, FormGroup, Validators } from "@angular/forms"
import { MatSnackBar } from "@angular/material/snack-bar"
import { DomSanitizer, SafeHtml } from "@angular/platform-browser"
import { Category } from "src/app/core/models/category.models"
import { AdminService } from "src/app/core/services/admin.service"
import { CategoryService } from "src/app/core/services/category.service"
import { CredentialsResponseDTO } from "src/app/core/models/registration.models"
import { FamilyStatus, Genre, MedicalCondition } from "src/app/core/models/enums"

@Component({
  selector: "app-family-register",
  templateUrl: "./family-register.component.html",
  styleUrls: ["./family-register.component.scss"],
})
export class FamilyRegisterComponent implements OnInit {
  familyForm!: FormGroup
  isLoading = false
  error: string | null = null
  categories: Category[] = []
  maxDate = new Date() // Today's date
  credentialsHtml: SafeHtml | null = null
  showCredentials = false
  
  // Age constraints
  minChildAge = 6;
  minParentAge = 18;

  // Enums for the template
  familyStatusEnum = FamilyStatus
  medicalConditionEnum = MedicalCondition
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
    this.familyForm = this.fb.group({
      parentInfo: this.fb.group({
        nom: ["", [Validators.required]],
        prenom: ["", [Validators.required]],
        email: ["", [Validators.required, Validators.email]],
      telephone: ["", [Validators.required, Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits
        adresse: [""],
      dateNaissance: ["", [Validators.required, this.minAgeValidator(this.minParentAge)]], // Must be 18+
        genre: ["", [Validators.required]],
       cin: ["", [Validators.required, Validators.pattern(/^[0-9]{8}$/)]], // Exactly 8 digits
      nonTechSavvy: [true],
      }),
      childrenInfo: this.fb.array([this.createChildForm()]),
    })
    
    // Listen for parent date of birth changes to validate age
    this.familyForm.get('parentInfo.dateNaissance')?.valueChanges.subscribe(value => {
      if (value) {
        const isAdult = this.checkParentAge(new Date(value));
        if (!isAdult) {
          this.snackBar.open(`يجب أن يكون عمر الوالد/الوالدة ${this.minParentAge} سنة على الأقل`, "إغلاق", {
            duration: 3000
          });
        }
      }
    });
  }

createChildForm(): FormGroup {
  return this.fb.group({
    nom: ['', Validators.required],
    prenom: ['', Validators.required],
    dateNaissance: ['', [Validators.required, this.childAgeValidator()]],
    familyStatus: [FamilyStatus.NORMAL, Validators.required],
    medicalConditions: [MedicalCondition.NONE],
    categoryIds: [[], [Validators.required, Validators.minLength(1)]],
    additionalNotes: ['']
  });
}


  // Add these validator functions
private minAgeValidator(minAge: number) {
  return (control: AbstractControl): { [key: string]: any } | null => {
    if (!control.value) return null;
    const birthDate = new Date(control.value);
    const age = this.calculateAge(birthDate);
    return age >= minAge ? null : { minAge: { requiredAge: minAge, actualAge: age } };
  };
}

private childAgeValidator() {
  return (control: AbstractControl): { [key: string]: any } | null => {
    if (!control.value) return null;
    const birthDate = new Date(control.value);
    const age = this.calculateAge(birthDate);
    return (age >= this.minChildAge && age < 18) ? null : { invalidChildAge: true };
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
  get childrenArray(): FormArray {
    return this.familyForm.get("childrenInfo") as FormArray
  }

  addChild(): void {
    this.childrenArray.push(this.createChildForm())
  }

  removeChild(index: number): void {
    if (this.childrenArray.length > 1) {
      this.childrenArray.removeAt(index)
    } else {
      this.snackBar.open("يجب أن يكون هناك طفل واحد على الأقل", "إغلاق", {
        duration: 3000,
      })
    }
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.categories = data
          console.log("Categories loaded successfully:", this.categories)
        } else {
          // For development purposes, provide mock categories if none are returned
          console.log("No categories returned, using mock categories for development")
          this.categories = [
            { id: 1, libelle: "المبتدئين", ageMin: 5, active: true },
            { id: 2, libelle: "المتوسطين", ageMin: 8, active: true },
            { id: 3, libelle: "المتقدمين", ageMin: 12, active: true },
          ]
        }
      },
      error: (err) => {
        console.error("Error loading categories:", err)

        // Check if it's an authentication error or server connectivity issue
        if (err.message.includes("invalid token") || err.message.includes("انتهت صلاحية")) {
          this.snackBar.open("مشكلة في المصادقة. يرجى تسجيل الدخول مرة أخرى.", "إغلاق", {
            duration: 5000,
            horizontalPosition: "center",
            verticalPosition: "bottom",
          })
        } else if (err.message.includes("اتصال") || err.message.includes("تلقي استجابة")) {
          this.snackBar.open("تعذر الاتصال بالخادم. يرجى التحقق من الاتصال بالإنترنت والخادم.", "إغلاق", {
            duration: 5000,
            horizontalPosition: "center",
            verticalPosition: "bottom",
          })
        }

        // Provide mock categories in case of error
        this.categories = [
          { id: 1, libelle: "المبتدئين", ageMin: 5, active: true },
          { id: 2, libelle: "المتوسطين", ageMin: 8, active: true },
          { id: 3, libelle: "المتقدمين", ageMin: 12, active: true },
        ]

        this.snackBar.open("فشل في تحميل الفئات، تم استخدام فئات افتراضية", "إغلاق", {
          duration: 3000,
          horizontalPosition: "center",
          verticalPosition: "bottom",
        })
      },
    })
  }

  checkParentAge(birthDate: Date): boolean {
    const today = new Date()
    const birth = new Date(birthDate)
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }

    return age >= this.minParentAge
  }

  checkChildAge(birthDate: Date): boolean {
    const today = new Date()
    const birth = new Date(birthDate)
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }

    return age < 18
  }
  
  checkValidChildAge(birthDate: Date): boolean {
    const today = new Date()
    const birth = new Date(birthDate)
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }

    return age >= this.minChildAge && age < 18
  }

async onSubmit(): Promise<void> {
  // Mark all fields as touched to show validation errors
  this.markAllFormControlsAsTouched();

  if (this.familyForm.invalid) {
    console.error('Form is invalid:', this.getFormValidationErrors());
    return;
  }

  // Prepare the data in backend-expected format
  const formData = this.prepareFormData();

  console.log('Submitting data:', formData);

  this.isLoading = true;
  this.error = null;

  try {
    const result$ = await this.adminService.registerFamily(formData);
    result$.subscribe({
      next: (response) => this.handleSuccess(response),
      error: (err) => this.handleError(err)
    });
  } catch (err) {
    this.handleError(err);
  }
}

private handleSuccess(response: CredentialsResponseDTO): void {
  this.isLoading = false;
  this.snackBar.open("تم تسجيل العائلة بنجاح!", "إغلاق", { duration: 5000 });
  
  if (response.printableHtml) {
    this.credentialsHtml = this.sanitizer.bypassSecurityTrustHtml(response.printableHtml);
    this.showCredentials = true;
  }
  
  this.createForm(); // Reset form
}

private handleError(err: any): void {
  this.isLoading = false;
  const errorMessage = err.error?.message || err.message || "حدث خطأ أثناء التسجيل";
  this.error = errorMessage;
  this.snackBar.open(errorMessage, "إغلاق", { duration: 5000 });
}
private prepareFormData(): any {
  const rawValue = this.familyForm.getRawValue();
  
  return {
    parentInfo: {
      nom: rawValue.parentInfo.nom,
      prenom: rawValue.parentInfo.prenom,
      email: rawValue.parentInfo.email,
      telephone: rawValue.parentInfo.telephone,
      adresse: rawValue.parentInfo.adresse,
      dateNaissance: this.formatDate(rawValue.parentInfo.dateNaissance),
      genre: rawValue.parentInfo.genre,
      cin: rawValue.parentInfo.cin,
      nonTechSavvy: rawValue.parentInfo.nonTechSavvy || false // Default to false if not provided
    },
   children: rawValue.childrenInfo.map((child: any) => {
      // Validate required fields
      if (!child.nom || !child.prenom || !child.dateNaissance) {
        throw new Error('Missing required child fields');
      }

      return {
        nom: child.nom.trim(),
        prenom: child.prenom.trim(),
        dateNaissance: this.formatDate(child.dateNaissance),
        familyStatus: this.validateFamilyStatus(child.familyStatus),
        medicalConditions: this.validateMedicalCondition(child.medicalConditions),
        categoryIds: this.validateCategoryIds(child.categoryIds),
        additionalNotes: (child.additionalNotes || '').trim()
      };
    })
  };
}
private validateFamilyStatus(status: any): string {
  return status && Object.values(FamilyStatus).includes(status)
    ? status.toString()
    : 'NORMAL';
}

private validateMedicalCondition(condition: any): string {
  return condition && Object.values(MedicalCondition).includes(condition)
    ? condition.toString()
    : 'NONE';
}

private validateCategoryIds(ids: any): number[] {
  if (!Array.isArray(ids)) return [];
  return ids.filter(id => Number.isInteger(id) && id > 0);
}
private formatDate(date: any): string {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

private markAllFormControlsAsTouched(): void {
  Object.values(this.familyForm.controls).forEach(control => {
    if (control instanceof FormGroup) {
      Object.values(control.controls).forEach(c => c.markAsTouched());
    } else if (control instanceof FormArray) {
      control.controls.forEach(group => {
        if (group instanceof FormGroup) {
          Object.values(group.controls).forEach(c => c.markAsTouched());
        }
      });
    }
  });
}
  resetForm(): void {
    this.createForm()
    this.showCredentials = false
    this.error = null
  }

  printCredentials(): void {
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(this.credentialsHtml as string)
      printWindow.document.close()
      printWindow.focus()
      printWindow.print()
    } else {
      this.snackBar.open("يرجى السماح بالنوافذ المنبثقة لطباعة بطاقة الاعتماد", "إغلاق", {
        duration: 5000,
      })
    }
  }

  // Add this helper function to get detailed validation errors
  getFormValidationErrors() {
    const errors: any = {}

    // Check parent info errors
    const parentInfo = this.familyForm.get("parentInfo")
    if (parentInfo instanceof FormGroup) {
      Object.keys(parentInfo.controls).forEach((key) => {
        const control = parentInfo.get(key)
        if (control && control.errors) {
          errors[`parentInfo.${key}`] = control.errors
        }
      })
    }

    // Check children errors
    const childrenArray = this.familyForm.get("childrenInfo") as FormArray
    childrenArray.controls.forEach((child, index) => {
      if (child instanceof FormGroup) {
        Object.keys(child.controls).forEach((key) => {
          const control = child.get(key)
          if (control && control.errors) {
            errors[`childrenInfo[${index}].${key}`] = control.errors
          }
        })
      }
    })

    return errors
  }
}
