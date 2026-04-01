import { Component, OnInit } from "@angular/core"
import { FormBuilder, FormGroup, Validators } from "@angular/forms"
import { MatSnackBar } from "@angular/material/snack-bar"
import { DomSanitizer, SafeHtml } from "@angular/platform-browser"
import { AdminService } from "src/app/core/services/admin.service"
import { CredentialsResponseDTO } from "src/app/core/models/registration.models"
import { Genre } from "src/app/core/models/enums"
import { finalize } from "rxjs/operators"

@Component({
  selector: "app-admin-parent-register",
  templateUrl: "./admin-parent-register.component.html",
  styleUrls: ["./admin-parent-register.component.scss"],
})
export class AdminParentRegisterComponent implements OnInit {
  registerForm!: FormGroup
  isLoading = false
  error: string | null = null
  maxDate = new Date() // Today's date
  credentialsHtml: SafeHtml | null = null
  showCredentials = false
  
  // Age constraint
  minParentAge = 18;

  // Add Genre enum for the template
  genreEnum = Genre
  username = ""
  password = ""
  fullName = ""

  constructor(
    private fb: FormBuilder,
    private adminService: AdminService,
    private snackBar: MatSnackBar,
    private sanitizer: DomSanitizer,
  ) {
    this.createForm()
  }

  ngOnInit(): void {
    // Check authentication on component load
    this.checkAuthentication()
  }

  createForm(): void {
    this.registerForm = this.fb.group({
      nom: ["", [Validators.required]],
      prenom: ["", [Validators.required]],
      email: ["", [Validators.required, Validators.email]],
      telephone: [""],
      adresse: [""],
      dateNaissance: ["", [Validators.required]],
      genre: ["", [Validators.required]],
      cin: ["", [Validators.required]],
      nonTechSavvy: [true], // Default to true for parents
    })
    
    // Listen for date of birth changes to validate age
    this.registerForm.get('dateNaissance')?.valueChanges.subscribe(value => {
      if (value) {
        const isAdult = this.checkParentAge(new Date(value));
        if (!isAdult) {
          this.snackBar.open(`يجب أن يكون عمر الوالد/الوالدة ${this.minParentAge} سنة على الأقل`, "إغلاق", {
            duration: 3000,
            horizontalPosition: "center",
            verticalPosition: "bottom",
          });
        }
      }
    });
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

  onSubmit(): void {
    console.log("Submit button clicked for parent registration")
    console.log("Form value:", this.registerForm.value)
    console.log("Form valid?", this.registerForm.valid)

    if (this.registerForm.invalid) {
      console.log("Form is invalid, marking fields as touched")
      // Mark all fields as touched to trigger validation messages
      Object.keys(this.registerForm.controls).forEach((key) => {
        this.registerForm.get(key)?.markAsTouched()
      })
      return
    }
    
    // Validate parent age
    const birthDate = this.registerForm.get('dateNaissance')?.value;
    if (birthDate && !this.checkParentAge(new Date(birthDate))) {
      this.snackBar.open(`يجب أن يكون عمر الوالد/الوالدة ${this.minParentAge} سنة على الأقل`, "إغلاق", {
        duration: 5000,
        horizontalPosition: "center",
        verticalPosition: "bottom",
      });
      return;
    }

    this.isLoading = true
    this.error = null
    this.showCredentials = false

    // Prepare the request data
    const formData = { ...this.registerForm.value }

    console.log("Submitting parent data:", formData)

    this.adminService
      .registerNonTechParent(formData)
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe({
        next: (response: CredentialsResponseDTO) => {
          console.log("Registration successful:", response)
          this.showCredentials = true
          this.username = response.username
          this.password = response.password
          this.fullName = response.fullName

          if (response.printableHtml) {
            this.credentialsHtml = this.sanitizer.bypassSecurityTrustHtml(response.printableHtml)
          }

          this.registerForm.reset()
          Object.keys(this.registerForm.controls).forEach((key) => {
            this.registerForm.get(key)?.setErrors(null)
          })
          this.snackBar.open("Parent registered successfully!", "Close", {
            duration: 3000,
          })
        },
        error: (error) => {
          console.error("Registration failed:", error)
          this.error = error.message || "Registration failed. Please try again."
          this.snackBar.open(this.error || "Registration failed. Please try again.", "Close", {
            duration: 5000,
          })
        },
      })
  }

  printCredentials(): void {
    const printWindow = window.open("", "_blank")
    if (printWindow) {
      printWindow.document.write(this.credentialsHtml as string)
      printWindow.document.close()
      printWindow.focus()
      setTimeout(() => {
        printWindow.print()
      }, 500)
    } else {
      alert("Please allow pop-ups to print credentials")
    }
  }

  // Placeholder for authentication check
  checkAuthentication(): void {
    // Implement your authentication check here
    // For example, check if the user is logged in and has the necessary roles
  }

  attemptLoginWithCustomAdmin(username: string, password: string): void {
    this.isLoading = true
    this.error = null
    
    // Call your auth service to test the connection
    this.adminService.testConnection(username, password)
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: () => {
          this.snackBar.open("تم الاتصال بنجاح! يمكنك الآن تسجيل الوالد/الوالدة", "إغلاق", {
            duration: 3000,
            horizontalPosition: "center",
            verticalPosition: "bottom",
          })
        },
        error: (err: Error) => {
          this.error = "فشل الاتصال! تأكد من اسم المستخدم وكلمة المرور"
          this.snackBar.open(this.error, "إغلاق", {
            duration: 5000,
            horizontalPosition: "center",
            verticalPosition: "bottom",
          })
        }
      })
  }
}
