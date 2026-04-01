import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Level } from '../../../../../core/models/level.models';
import { Category } from '../../../../../core/models/category.models';
import { LevelService } from '../../../../../core/services/level.service';
import { CategoryService } from '../../../../../core/services/category.service';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-level-management',
  templateUrl: './level-management.component.html',
  styleUrls: ['./level-management.component.scss']
})
export class LevelManagementComponent implements OnInit {
  levelForm: FormGroup;
  levels: Level[] = [];
  categories: Category[] = [];
  isEditMode = false;
  isLoading = false;
  currentLevelId: number | null = null;
  // Pagination
  page = 0;
  size = 10;
  totalLevels = 0;
  searchQuery = '';

  constructor(
    private fb: FormBuilder,
    private levelService: LevelService,
    private categoryService: CategoryService,
    private snackBar: MatSnackBar
  ) {
    this.levelForm = this.fb.group({
      libelle: ['', Validators.required],
      ordre: [1, Validators.required],
      isTerminal: [false],
      category: [null, Validators.required]
    });
  }

  ngOnInit(): void {
    this.loadLevels();
    this.loadCategories();
  }

  loadLevels() {
    this.isLoading = true;
    this.levelService.getLevels(this.page, this.size).subscribe({
      next: (res) => {
        this.levels = res.content;
        this.totalLevels = res.totalElements;
        this.isLoading = false;
      },
      error: () => {
        this.snackBar.open('خطأ في تحميل المستويات', 'إغلاق', { duration: 3000 });
        this.isLoading = false;
      }
    });
  }

  loadCategories() {
    this.categoryService.getCategories().subscribe({
      next: (categories) => this.categories = categories,
      error: () => this.snackBar.open('خطأ في تحميل الفئات', 'إغلاق', { duration: 3000 })
    });
  }

  onSubmit() {
    if (this.levelForm.invalid) return;
    this.isLoading = true;
    // Send only the category id
    const formValue = this.levelForm.value;
    const levelData = {
      ...formValue,
      category: { id: formValue.category.id }
    };

    if (this.isEditMode && this.currentLevelId) {
      this.levelService.updateLevel(this.currentLevelId, levelData).subscribe({
        next: () => {
          this.snackBar.open('تم تحديث المستوى', 'إغلاق', { duration: 3000 });
          this.resetForm();
          this.loadLevels();
        },
        error: (err) => {
          this.snackBar.open(err.error || 'خطأ في تحديث المستوى', 'إغلاق', { duration: 3000 });
          this.isLoading = false;
        }
      });
    } else {
      this.levelService.saveLevel(levelData).subscribe({
        next: () => {
          this.snackBar.open('تم إضافة المستوى', 'إغلاق', { duration: 3000 });
          this.resetForm();
          this.loadLevels();
        },
        error: (err) => {
          this.snackBar.open(err.error || 'خطأ في إضافة المستوى', 'إغلاق', { duration: 3000 });
          this.isLoading = false;
        }
      });
    }
  }

  editLevel(level: Level) {
    this.isEditMode = true;
    this.currentLevelId = level.id;
    // Find the full category object for the select
    const category = this.categories.find(cat => cat.id === level.category.id);
    this.levelForm.patchValue({
      libelle: level.libelle,
      ordre: level.ordre,
      isTerminal: level.isTerminal,
      category: category || level.category
    });
  }

  deleteLevel(id: number) {
    if (confirm('هل أنت متأكد من حذف هذا المستوى؟')) {
      this.isLoading = true;
      this.levelService.deleteLevel(id).subscribe({
        next: () => {
          this.snackBar.open('تم حذف المستوى', 'إغلاق', { duration: 3000 });
          this.loadLevels();
        },
        error: () => {
          this.snackBar.open('خطأ في حذف المستوى', 'إغلاق', { duration: 3000 });
          this.isLoading = false;
        }
      });
    }
  }

  resetForm() {
    this.levelForm.reset({ libelle: '', ordre: 1, isTerminal: false, category: null });
    this.isEditMode = false;
    this.currentLevelId = null;
    this.isLoading = false;
  }

  // Add pagination and search methods as needed
} 