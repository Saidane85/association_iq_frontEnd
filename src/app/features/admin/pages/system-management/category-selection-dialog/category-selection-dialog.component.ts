// src/app/components/category-selection-dialog/category-selection-dialog.component.ts
import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { HttpClient } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from 'src/environments/environment';

interface Category {
  id: number;
  libelle: string; 
}

@Component({
  selector: 'app-category-selection-dialog',
  templateUrl: './category-selection-dialog.component.html',
  styleUrls: ['./category-selection-dialog.component.scss']
})
export class CategorySelectionDialogComponent implements OnInit {
  categories: Category[] = [];
  selectedCategoryId: number | null = null;
  isLoading = false;

  constructor(
    public dialogRef: MatDialogRef<CategorySelectionDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { candidateId: number },
    private http: HttpClient,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.isLoading = true;
    this.http.get<Category[]>(`${environment.apiUrl}/categories/active`).subscribe({
      next: (categories) => {
        this.categories = categories;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        const errorMessage = err.error?.message || 'خطأ في تحميل الفئات';
        this.snackBar.open(errorMessage, 'إغلاق', { duration: 5000 });
      }
    });
  }

  onSubmit(): void {
    if (this.selectedCategoryId) {
      this.dialogRef.close(this.selectedCategoryId);
    } else {
      this.snackBar.open('يرجى اختيار فئة', 'إغلاق', { duration: 3000 });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}