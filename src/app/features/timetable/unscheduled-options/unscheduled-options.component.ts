import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-unscheduled-options-dialog',
  template: `
    <h2 mat-dialog-title>معالجة الفصول غير المجدولة</h2>
    <mat-dialog-content>
      <p>الفصول التالية لم يتم جدولتها بسبب نقص الموارد:</p>
      <ul>
        <li *ngFor="let entry of data.unscheduledClasses | keyvalue">
          {{ entry.key }}: {{ entry.value }}
        </li>
      </ul>
      <p>ما الإجراء المطلوب؟</p>
      <!-- Ajout du menu déroulant pour choisir la ressource -->
      <mat-form-field appearance="fill" style="width: 100%;">
        <mat-label>اختر نوع الموارد لإضافتها</mat-label>
        <mat-select [(ngModel)]="selectedResource">
          <mat-option *ngFor="let resource of resources" [value]="resource.path">
            {{ resource.titleAr }}
          </mat-option>
        </mat-select>
      </mat-form-field>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onIgnore()">تجاهل</button>
      <button mat-button (click)="onAddResources()" [disabled]="!selectedResource">إضافة موارد</button>
      <button mat-raised-button color="primary" (click)="onRegenerate()" [disabled]="data.timetable.status !== 'DRAFT'">إعادة إنشاء</button>
      <button mat-button (click)="onCancel()">إلغاء</button>
    </mat-dialog-actions>
  `,
  styles: [`
    mat-form-field {
      margin-top: 16px;
    }
  `]
})
export class UnscheduledOptionsDialogComponent {
  // Liste des ressources à partir des routes
  resources = [
    { titleAr: "القاعات", path: "/dashboard/admin/system-management/rooms" },
    { titleAr: "فترات الوقت", path: "/dashboard/admin/system-management/time-slots" }
  ];

  selectedResource: string | null = null; // Stocke la route sélectionnée

  constructor(
    public dialogRef: MatDialogRef<UnscheduledOptionsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { unscheduledClasses: Map<string, string>, timetable: any }
  ) {}

  onIgnore(): void { this.dialogRef.close({ action: 'ignore' }); }
  onAddResources(): void { 
    this.dialogRef.close({ action: 'addResources', path: this.selectedResource });
  }
  onRegenerate(): void { this.dialogRef.close({ action: 'regenerate' }); }
  onCancel(): void { this.dialogRef.close(null); }
}