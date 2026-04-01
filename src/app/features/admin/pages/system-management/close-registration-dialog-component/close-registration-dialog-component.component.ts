import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
@Component({
  selector: "app-close-registration-dialog",
  template: `
    <h2 mat-dialog-title>إغلاق فترة التسجيل</h2>
    <mat-dialog-content>
      <p>اختر خيارات التعيين التلقائي عند إغلاق التسجيل:</p>
      
      <mat-checkbox [(ngModel)]="data.assignContinuing" class="assignment-option">
        تعيين الطلاب المستمرين من السنة السابقة
      </mat-checkbox>
      
      <mat-checkbox [(ngModel)]="data.assignNew" class="assignment-option">
        تعيين الطلاب الجدد المنتظرين
      </mat-checkbox>
      
      <mat-card class="info-card">
        <mat-card-content>
          <mat-icon>info</mat-icon>
          <p>
            <strong>ملاحظة:</strong> سيتم إغلاق التسجيل نهائياً وتشغيل التعيين التلقائي حسب الخيارات المحددة.
            يمكنك إعادة فتح التسجيل لاحقاً إذا لزم الأمر.
          </p>
        </mat-card-content>
      </mat-card>
    </mat-dialog-content>
    
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">إلغاء</button>
      <button mat-raised-button color="warn" (click)="onConfirm()">
        إغلاق التسجيل
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
    .assignment-option {
      display: block;
      margin: 16px 0;
    }
    .info-card {
      margin: 16px 0;
      background-color: #e3f2fd;
    }
    .info-card mat-icon {
      color: #1976d2;
      margin-left: 8px;
    }
  `,
  ],
})

export class CloseRegistrationDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<CloseRegistrationDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  onCancel(): void {
    this.dialogRef.close()
  }

  onConfirm(): void {
    this.dialogRef.close(this.data)
  }
}

