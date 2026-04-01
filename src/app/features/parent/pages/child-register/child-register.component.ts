import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { ChildRegistrationRequest } from 'src/app/core/models/auth.models';
import { CategoryService } from 'src/app/core/services/category.service';
import { RegistrationService } from 'src/app/core/services/registration.service';
import { AuthService } from 'src/app/core/services/auth.service';
import { finalize } from 'rxjs/operators';
import { FamilyStatus, MedicalCondition } from 'src/app/core/models/enums';

@Component({
  selector: 'app-child-register',
  templateUrl: './child-register.component.html',
  styleUrls: ['./child-register.component.scss']
})
export class ChildRegisterComponent implements OnInit {
  childForm: FormGroup;
  isLoading = false;
  error: string | null = null;
  success: string | null = null;
  categories: any[] = [];
  minChildAge = 6;
  maxChildAge = 18;
  maxDate = new Date(); // Today
  minDate = new Date();
  
  // Enums for the template
  familyStatusEnum = FamilyStatus;
  medicalConditionEnum = MedicalCondition;
  
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private registrationService: RegistrationService,
    private categoryService: CategoryService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {
    this.childForm = this.fb.group({
      nom: ['', [Validators.required]],
      prenom: ['', [Validators.required]],
      dateNaissance: ['', [Validators.required]],
      categoryIds: [[], [Validators.required]],
      familyStatus: [FamilyStatus.NORMAL, [Validators.required]],
      medicalConditions: [MedicalCondition.NONE],
      additionalNotes: ['']
    });
    
    // Set min date (18 years ago) and max date (6 years ago)
    const today = new Date();
    this.minDate = new Date(today.getFullYear() - this.maxChildAge, today.getMonth(), today.getDate());
    this.maxDate = new Date(today.getFullYear() - this.minChildAge, today.getMonth(), today.getDate());
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.isLoading = true;
    this.categoryService.getCategories()
      .pipe(finalize(() => this.isLoading = false))
      .subscribe({
        next: (categories) => {
          this.categories = categories;
        },
        error: (err) => {
          console.error('Error loading categories:', err);
          this.snackBar.open('Failed to load categories', 'Close', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onSubmit(): void {
    if (this.childForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.error = null;
    this.success = null;

    // Get the current user profile from the API directly instead of relying on stored data
    this.authService.getUserProfile().subscribe({
      next: (user) => {
        if (!user || !user.id || user.id === 0) {
          console.error('Invalid or missing parent ID:', user);
          this.snackBar.open('You must be logged in as a parent to register a child', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
          this.isLoading = false;
          return;
        }

        const formData = this.childForm.value;
        
        // Create request payload - convert enums to their string values
        const childData: ChildRegistrationRequest = {
          nom: formData.nom,
          prenom: formData.prenom,
          dateNaissance: formData.dateNaissance,
          categoryIds: formData.categoryIds,
          familyStatus: formData.familyStatus,
          medicalConditions: formData.medicalConditions,
          additionalNotes: formData.additionalNotes
        };

        console.log('Registering child with parent ID:', user.id);
        this.registrationService.registerChild(user.id, childData)
          .pipe(finalize(() => this.isLoading = false))
          .subscribe({
            next: (response) => {
              this.success = 'Child registered successfully';
              this.snackBar.open('Child registered successfully', 'Close', {
                duration: 3000,
                panelClass: ['success-snackbar']
              });
              this.childForm.reset();
              // Set default values after reset
              this.childForm.patchValue({
                familyStatus: FamilyStatus.NORMAL,
                medicalConditions: MedicalCondition.NONE
              });
              
              // Navigate to children list or dashboard
              setTimeout(() => {
                this.router.navigate(['/dashboard/parent']);
              }, 2000);
            },
            error: (err) => {
              console.error('Error registering child:', err);
              this.error = err.error?.message || 'Failed to register child';
              this.snackBar.open(this.error || 'Unknown error occurred', 'Close', {
                duration: 5000,
                panelClass: ['error-snackbar']
              });
            }
          });
      },
      error: (err) => {
        console.error('Error fetching parent profile:', err);
        this.isLoading = false;
        this.snackBar.open('Error fetching parent profile. Please try again later.', 'Close', {
          duration: 5000,
          panelClass: ['error-snackbar']
        });
      }
    });
  }

  validateAge(): boolean {
    const birthDate = this.childForm.get('dateNaissance')?.value;
    if (!birthDate) return true;

    const today = new Date();
    const birth = new Date(birthDate);
    const age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      return age - 1 >= this.minChildAge && age - 1 <= this.maxChildAge;
    }
    
    return age >= this.minChildAge && age <= this.maxChildAge;
  }
} 