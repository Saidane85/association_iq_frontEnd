import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTableDataSource } from '@angular/material/table';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Category } from '../../../../../core/models/category.models';
import { CategoryService } from '../../../../../core/services/category.service';

@Component({
  selector: 'app-category-management',
  templateUrl: './category-management.component.html',
  styleUrls: ['./category-management.component.scss']
})
export class CategoryManagementComponent implements OnInit {
  displayedColumns: string[] = ['id', 'libelle', 'ageMin', 'active', 'actions'];
  dataSource = new MatTableDataSource<Category>();
  
  categoryForm: FormGroup;
  isEditMode = false;
  currentCategoryId: number | null = null;
  isLoading = false;
  searchQuery = '';
  totalCategories = 0;
  pageSize = 10;
  currentPage = 0;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  constructor(
    private categoryService: CategoryService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private fb: FormBuilder
  ) {
    this.categoryForm = this.fb.group({
      libelle: ['', [Validators.required, Validators.minLength(3)]],
      ageMin: [7, [Validators.required, Validators.min(3)]],
      active: [true]
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
  }

  loadCategories() {
    this.isLoading = true;
    
    if (this.searchQuery?.trim()) {
      this.searchCategories();
      return;
    }
    
    this.categoryService.getCategories().subscribe({
      next: (data) => {
        this.dataSource.data = data;
        this.totalCategories = data.length;
        this.isLoading = false;
      },
      error: (error) => {
        this.snackBar.open('حدث خطأ أثناء تحميل التصنيفات', 'إغلاق', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
        this.isLoading = false;
      }
    });
  }

  searchCategories() {
    this.isLoading = true;
    this.categoryService.searchCategories(this.searchQuery, this.currentPage, this.pageSize).subscribe({
      next: (data) => {
        this.dataSource.data = data.content;
        this.totalCategories = data.totalElements;
        this.isLoading = false;
      },
      error: (error) => {
        this.snackBar.open('حدث خطأ أثناء البحث في التصنيفات', 'إغلاق', {
          duration: 3000,
          panelClass: ['error-snackbar']
        });
        this.isLoading = false;
      }
    });
  }

  onSearch() {
    this.currentPage = 0;
    if (this.paginator) {
      this.paginator.firstPage();
    }
    this.loadCategories();
  }

  onPageChange(event: any) {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.loadCategories();
  }

  onSubmit() {
    if (this.categoryForm.invalid) {
      return;
    }

    const categoryData = this.categoryForm.value;
    this.isLoading = true;

    if (this.isEditMode && this.currentCategoryId) {
      // Update existing category
      this.categoryService.updateCategory(this.currentCategoryId, categoryData).subscribe({
        next: (updatedCategory) => {
          this.snackBar.open('تم تحديث التصنيف بنجاح', 'إغلاق', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.resetForm();
          this.loadCategories();
        },
        error: (error) => {
          this.snackBar.open('حدث خطأ أثناء تحديث التصنيف', 'إغلاق', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
          this.isLoading = false;
        }
      });
    } else {
      // Create new category
      this.categoryService.createCategory(categoryData).subscribe({
        next: (newCategory) => {
          this.snackBar.open('تم إضافة التصنيف بنجاح', 'إغلاق', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.resetForm();
          this.loadCategories();
        },
        error: (error) => {
          let errorMessage = 'حدث خطأ أثناء إضافة التصنيف';
          if (error.status === 409) {
            errorMessage = 'هذا التصنيف موجود بالفعل';
          }
          this.snackBar.open(errorMessage, 'إغلاق', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
          this.isLoading = false;
        }
      });
    }
  }

  editCategory(category: Category) {
    this.isEditMode = true;
    this.currentCategoryId = category.id!;
    this.categoryForm.patchValue({
      libelle: category.libelle,
      ageMin: category.ageMin,
      active: category.active
    });
  }

  deleteCategory(id: number) {
    if (confirm('هل أنت متأكد من حذف هذا التصنيف؟ قد يؤثر ذلك على المستويات المرتبطة به')) {
      this.isLoading = true;
      this.categoryService.deleteCategory(id).subscribe({
        next: (_) => {
          this.snackBar.open('تم حذف التصنيف بنجاح', 'إغلاق', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.loadCategories();
        },
        error: (error) => {
          let errorMessage = 'حدث خطأ أثناء حذف التصنيف';
          if (error.status === 409) {
            errorMessage = 'لا يمكن حذف التصنيف لأنه مرتبط بمستويات';
          }
          this.snackBar.open(errorMessage, 'إغلاق', {
            duration: 3000,
            panelClass: ['error-snackbar']
          });
          this.isLoading = false;
        }
      });
    }
  }

  resetForm() {
    this.categoryForm.reset({
      libelle: '',
      ageMin: 7,
      active: true
    });
    this.isEditMode = false;
    this.currentCategoryId = null;
    this.isLoading = false;
  }

  viewLevels(categoryId: number) {
    // Navigate to levels with categoryId filter
    console.log('View levels for category ID:', categoryId);
  }
} 