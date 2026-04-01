import { Component } from "@angular/core"
import type { MatDialogRef } from "@angular/material/dialog"

interface ConfirmDialogData {
  title: string
  message: string
  confirmText?: string
  cancelText?: string
}

@Component({
  selector: "app-confirm-dialog",
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    
    <mat-dialog-content>
      <p>{{ data.message }}</p>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">
        {{ data.cancelText || 'إلغاء' }}
      </button>
      <button mat-raised-button color="warn" (click)="onConfirm()">
        {{ data.confirmText || 'تأكيد' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
    mat-dialog-content {
      padding: 20px 0;
    }

    mat-dialog-content p {
      margin: 0;
      font-size: 1rem;
      line-height: 1.5;
    }
  `,
  ],
})
export class ConfirmDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    public data: ConfirmDialogData, // Removed @Inject decorator as it's not valid here
  ) {}

  onConfirm(): void {
    this.dialogRef.close(true)
  }

  onCancel(): void {
    this.dialogRef.close(false)
  }
}
