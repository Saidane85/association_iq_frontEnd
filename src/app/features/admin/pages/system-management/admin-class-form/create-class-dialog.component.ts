import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ClassManagementService } from 'src/app/core/services/class-management.service';

@Component({
  selector: 'app-create-class-dialog',
  templateUrl: './create-class-dialog.component.html',
  styleUrls: ['./create-class-dialog.component.scss']
})
export class CreateClassDialogComponent implements OnInit {
  form: FormGroup;
  levels: { id: number, name: string }[] = [];
  genres = ['ذكر', 'أنثى', 'مختلط'];

  constructor(
    private fb: FormBuilder,
    private classManagementService: ClassManagementService,
    private dialogRef: MatDialogRef<CreateClassDialogComponent>,
    private snackBar: MatSnackBar,
    @Inject(MAT_DIALOG_DATA) public data: { levelId?: number, categoryId?: number } // ADD THIS LINE
  ) {
    this.form = this.fb.group({
      libelle: ['', [Validators.required, Validators.minLength(3)]],
      levelId: [this.data?.levelId || null, Validators.required], // CHANGE THIS LINE
      genre: ['مختلط'] // CHANGE THIS LINE - set default
    });
  }

  ngOnInit(): void {
    this.classManagementService.getLevels().subscribe({
      next: (levels) => {
        this.levels = levels;
        // ADD THESE LINES - filter by category if provided
        if (this.data?.categoryId) {
          this.levels = levels.filter(level => level.categoryId === this.data.categoryId);
        }
      },
      error: () => this.snackBar.open('خطأ في تحميل المستويات', 'إغلاق', { duration: 3000 })
    });
  }

  submit(): void {
    if (this.form.valid) {
      // REPLACE THE ENTIRE REQUEST OBJECT WITH THIS:
      const request = {
        libelle: this.form.value.libelle,
        levelId: this.form.value.levelId,
        genre: this.mapGenreToBackend(this.form.value.genre) // USE NEW MAPPING FUNCTION
      };

      console.log('Creating class with:', request); // ADD THIS FOR DEBUGGING

      this.classManagementService.createClass(request).subscribe({
        next: (response) => {
          console.log('Success:', response); // ADD THIS FOR DEBUGGING
          this.snackBar.open('تم إنشاء الفصل بنجاح', 'إغلاق', { duration: 3000 });
          this.dialogRef.close(response); // CHANGE THIS LINE
        },
        error: (err) => {
          console.error('Error:', err); // ADD THIS FOR DEBUGGING
          const errorMessage = err.error?.error || err.error?.message || 'خطأ في إنشاء الفصل';
          this.snackBar.open(errorMessage, 'إغلاق', { duration: 3000 });
        }
      });
    }
  }

  // ADD THIS NEW FUNCTION:
  private mapGenreToBackend(frontendGenre: string): string {
    switch (frontendGenre) {
      case 'ذكر': return 'HOMME';
      case 'أنثى': return 'FEMME';
      case 'مختلط': return 'MIXED';
      default: return 'MIXED';
    }
  }

  cancel(): void {
    this.dialogRef.close();
  }
}