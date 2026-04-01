// conflict-resolution-dialog.component.ts
import { Component, Inject } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { MatSnackBar, MatSnackBarRef } from "@angular/material/snack-bar";
import { ConflictDTO } from "src/app/core/models/conflict.model";
import { RelocateSessionRequest, Session } from "src/app/core/models/session.models";
import { Room, TimeSlot } from "src/app/core/models/timetable.model";
import { TimetableManagementService } from "src/app/core/services/timetable-management.service";
import { finalize } from 'rxjs/operators';
import { FormControl } from '@angular/forms';

@Component({
  selector: "app-conflict-resolution-dialog",
  templateUrl: "./conflict-resolution-dialog.component.html",
  styleUrls: ["./conflict-resolution-dialog.component.css"]
})
export class ConflictResolutionDialogComponent {
  conflictsByType: { [type: string]: ConflictDTO[] } = {};
  applyingForce = false; // Loading state
  alternativeSlots: RelocateSessionRequest[] = [];
  loadingAlternatives = false;
  selectedAlternative: RelocateSessionRequest | null = null;
  selectedResolution = new FormControl('');
private currentSnackBar: MatSnackBarRef<any> | null = null; // Track active snackbar
 

constructor(
  public dialogRef: MatDialogRef<ConflictResolutionDialogComponent>,
  @Inject(MAT_DIALOG_DATA) public data: {
    session: Session;
    conflicts: ConflictDTO[];
    request: RelocateSessionRequest;
    timeSlots: TimeSlot[];
    rooms: Room[];
    teachers?: any[];
    forceOnly?: boolean;
    alternativeSlots?: RelocateSessionRequest[];
  },
  private managementService: TimetableManagementService,
  private snackBar: MatSnackBar
) {
  console.log('ConflictResolutionDialog opened with data:', {
    sessionId: data.session.id,
    conflicts: data.conflicts.map(c => ({
      conflictType: c.conflictType,
      messageAr: c.messageAr
    })),
    request: data.request
  });
  this.initializeConflicts();
  console.log('Conflicts by type:', this.conflictsByType);

  // Only load alternatives if there's no TEACHER_CONFLICT
  if (!this.data.conflicts.some(c => c.conflictType === 'TEACHER_CONFLICT')) {
    console.log('No TEACHER_CONFLICT, loading alternatives');
    this.loadAlternativeSlots();
  } else {
    console.log('TEACHER_CONFLICT detected, showing alert');
    this.showSnackBar("لا يمكن تعيين المعلم - لديه حصة أخرى في نفس الوقت", "حسناً", {
      duration: 10000,
      panelClass: ['error-snackbar']
    });
    setTimeout(() => {
      console.log('Closing dialog after TEACHER_CONFLICT alert');
      this.dialogRef.close();
    }, 1000);
  }

  if (this.data.forceOnly === true) {
    console.log('ForceOnly is true, will apply force automatically');
    setTimeout(() => this.applyForce(), 500);
  }

  this.alternativeSlots = data.alternativeSlots || [];
}
  private loadAlternativeSlots(): void {
    this.loadingAlternatives = true;
    this.managementService.findAlternativeSlot(this.data.session.id)
      .pipe(
        finalize(() => this.loadingAlternatives = false)
      )
      .subscribe({
        next: (slots) => {
          this.alternativeSlots = slots;
          // Filter out the current request if it exists in alternatives
          this.alternativeSlots = this.alternativeSlots.filter(slot => 
            !(slot.newDay === this.data.request.newDay && 
              slot.newTimeSlotId === this.data.request.newTimeSlotId &&
              slot.newRoomId === this.data.request.newRoomId)
          );
        },
        error: (err) => {
          console.error('Error loading alternative slots:', err);
          this.snackBar.open("فشل في تحميل الخيارات البديلة", "إغلاق", { duration: 3000 });
        }
      });
  }
  applyAlternative(): void {
    if (!this.selectedAlternative) return;
  
    this.applyingForce = true;
    this.managementService.relocateSession(
      this.data.session.id, 
      this.selectedAlternative
    ).pipe(
      finalize(() => this.applyingForce = false)
    ).subscribe({
      next: () => {
        this.snackBar.open("تم تطبيق الخيار البديل بنجاح", "إغلاق", { duration: 5000 });
        this.dialogRef.close({
          type: 'alternative',
          success: true,
          alternative: this.selectedAlternative
        });
      },
      error: (err) => {
        this.snackBar.open("فشل في تطبيق الخيار البديل", "إغلاق", { duration: 5000 });
      }
    });
  }
  private initializeConflicts(): void {
    this.conflictsByType = {};
    this.data.conflicts.forEach(conflict => {
      const type = conflict.conflictType;
      if (!this.conflictsByType[type]) {
        this.conflictsByType[type] = [];
      }
      this.conflictsByType[type].push(conflict);
    });
  }

applyForce(): void {
  this.applyingForce = true;
  const forceRequest: RelocateSessionRequest = {
    ...this.data.request,
    force: true
  };

  this.showSnackBar("جاري تطبيق التغييرات بالقوة...", "إغلاق", {
    duration: 0 // Persistent until request completes
  });

  this.managementService.relocateSession(this.data.session.id, forceRequest)
    .pipe(
      finalize(() => {
        this.applyingForce = false;
        if (this.currentSnackBar) {
          this.currentSnackBar.dismiss();
        }
      })
    )
    .subscribe({
      next: (result) => {
        this.showSnackBar("تم التطبيق بالقوة بنجاح", "إغلاق", {
          duration: 5000
        });
        this.dialogRef.close({
          type: 'force',
          success: true
        });
      },
      error: (err) => {
        console.log('Error in applyForce:', err);
        let errorMessage = 'فشل في التطبيق بالقوة';
        if (err.error?.message?.includes("already has a session") || this.data.conflicts.some(c => c.conflictType === 'TEACHER_CONFLICT')) {
          errorMessage = "لا يمكن تعيين المعلم - لديه حصة أخرى في نفس الوقت";
        }
        this.showSnackBar(errorMessage, 'حسناً', {
          duration: 10000,
          panelClass: ['error-snackbar']
        });
        this.dialogRef.close(); // Close dialog after alert
      }
    });
}


  cancel(): void {
    console.log('Dialog cancelled');
    this.dialogRef.close();
  }

  // UI Helpers
  getConflictTypes(): string[] {
    return Object.keys(this.conflictsByType);
  }
private showSnackBar(message: string, action: string, config: any): void {
  if (this.currentSnackBar) {
    this.currentSnackBar.dismiss(); // Dismiss any existing snackbar
  }
  this.currentSnackBar = this.snackBar.open(message, action, config);
}
  getConflictTypeColor(type: string): string {
    const colorMap: Record<string, string> = {
      'TEACHER_CONFLICT': "#f44336",
      'ROOM_CONFLICT': "#ff9800",
      'STUDENT_CONFLICT': "#e91e63",
      'TIME_CONFLICT': "#9c27b0"
    };
    return colorMap[type] || "#607d8b";
  }

  getConflictTypeIcon(type: string): string {
    const iconMap: Record<string, string> = {
      'TEACHER_CONFLICT': "person",
      'ROOM_CONFLICT': "meeting_room",
      'STUDENT_CONFLICT': "groups",
      'TIME_CONFLICT': "schedule"
    };
    return iconMap[type] || "warning";
  }

  getConflictDisplayMessage(conflict: ConflictDTO): string {
    return conflict.messageAr || conflict.message || `تعارض: ${conflict.conflictType}`;
  }

  getTimeSlotName(id: number): string {
    const slot = this.data.timeSlots.find(s => s.id === id);
    return slot ? `${slot.nameAr} (${slot.startTime}-${slot.endTime})` : "غير معروف";
  }

  getRoomName(id?: number): string {
    if (id === undefined) return 'غير محدد';
    const room = this.data.rooms.find(r => r.id === id);
    return room ? room.libelle : "غير معروف";
  }

  getDayName(day: string): string {
    const days: Record<string, string> = {
      'MONDAY': "الإثنين",
      'TUESDAY': "الثلاثاء",
      'WEDNESDAY': "الأربعاء",
      'THURSDAY': "الخميس",
      'FRIDAY': "الجمعة",
      'SATURDAY': "السبت",
      'SUNDAY': "الأحد"
    };
    return days[day.toUpperCase()] || day;
  }

  getConflictTypeName(type: string): string {
    const typeNames: Record<string, string> = {
      'TEACHER_CONFLICT': 'تعارض المعلم',
      'ROOM_CONFLICT': 'تعارض القاعة',
      'STUDENT_CONFLICT': 'تعارض الطلاب',
      'TIME_CONFLICT': 'تعارض الوقت'
    };
    return typeNames[type] || type;
  }

  onNoClick(): void {
    this.dialogRef.close();
  }

  onResolve(): void {
    this.dialogRef.close(this.selectedResolution.value);
  }

  // Helper methods for displaying room and teacher types
  getRoomType(roomId?: number): string | null {
    if (roomId === undefined || roomId === null || !this.data.rooms) return null;
    const room = this.data.rooms.find(r => r.id === roomId);
    return room && (room as any).type ? (room as any).type : null;
  }
  
  getTeacherType(teacherId?: number): string | null {
    if (teacherId === undefined || teacherId === null || !this.data.teachers) return null;
    const teacher = this.data.teachers.find(t => t.id === teacherId);
    return teacher && (teacher as any).typeProf ? (teacher as any).typeProf : null;
  }
}

function finalizeLocal(arg0: () => void): import("rxjs").OperatorFunction<Session, unknown> {
  throw new Error("Function not implemented.");
}
