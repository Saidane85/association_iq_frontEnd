import { Component, Inject } from "@angular/core";
import { MAT_DIALOG_DATA, MatDialogRef, MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { Session, RelocateSessionRequest } from "src/app/core/models/session.models";
import { ConflictDTO } from "src/app/core/models/conflict.model";
import { TimetableManagementService } from "src/app/core/services/timetable-management.service";
import { catchError, finalize } from "rxjs/operators";
import { forkJoin, throwError, lastValueFrom } from "rxjs";
import { Room } from "src/app/core/models/timetable.model";
import { ConflictResolutionDialogComponent } from "../conflict-resolution-dialog/conflict-resolution-dialog.component";

@Component({
  selector: "app-session-details",
  templateUrl: "./session-details.component.html",
  styleUrls: ["./session-details.component.css"],
})
export class SessionDetailsComponent {
  editedSession: Session;
  relocateRequest: RelocateSessionRequest;
  isSaving = false;
  lastConflicts: ConflictDTO[] = [];
  private lastChangesCheck: { result: boolean; timestamp: number } | null = null;

  constructor(
    public dialogRef: MatDialogRef<SessionDetailsComponent>,
    @Inject(MAT_DIALOG_DATA) public data: {
      session: Session,
      sessions: Session[],
      isLocked: boolean,
      timetableId: number,
      rooms: any[],
      days: string[],
      timeSlots: any[],
      teachers: any[]
    },
    private timetableService: TimetableManagementService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.editedSession = { ...data.session };
    this.relocateRequest = {
      newDay: data.session.day,
      newTimeSlotId: data.session.timeSlotId,
      newRoomId: this.findCorrectRoomId()
    };
    console.log('Initial room resolution:', {
      sessionRoomId: data.session.roomId,
      sessionRoomName: data.session.roomName,
      resolvedRoomId: this.relocateRequest.newRoomId,
      availableRooms: data.rooms.map(r => ({ id: r.id, name: r.libelle }))
    });
  }

  ngOnInit() {
    console.log("=== ROOMS DATA ===");
    this.data.rooms.forEach((room, index) => {
      console.log(`Index ${index}: ID=${room.id}, Name=${room.libelle}`);
    });
    console.log("=== CURRENT SESSION ===");
    console.log(`Session roomId: ${this.data.session.roomId}`);
    console.log(`Session roomName: ${this.data.session.roomName}`);
    console.log("Available Teachers:", this.data.teachers);
    console.log("Current Teacher ID:", this.editedSession.teacherId);
    const matchedRoom = this.data.rooms.find(r => r.libelle === this.data.session.roomName);
    console.log("Matched room by name:", matchedRoom?.id);
  }

saveChanges(): void {
    if (this.data.isLocked) {
      this.snackBar.open("الجدول مقفل. لا يمكن تعديل الحصص.", "إغلاق", { duration: 5000 });
      return;
    }

    if (!this.hasChanges()) {
      this.snackBar.open("لم تقم بإجراء أي تغييرات", "إغلاق", { duration: 3000 });
      return;
    }

    this.isSaving = true;

    const updateObservables = [];

    // Handle teacher changes
    if (this.editedSession.teacherId !== (this.data.session.teacherId ?? null)) {
      if (this.editedSession.teacherId === null || this.editedSession.teacherId === undefined) {
        updateObservables.push(this.timetableService.removeTeacherFromSession(this.editedSession.id));
      } else {
        updateObservables.push(this.timetableService.assignTeacherToSession(
          this.editedSession.id,
          this.editedSession.teacherId
        ));
      }
    }

    // Handle location changes
    if (this.hasLocationChanges()) {
      updateObservables.push(this.timetableService.relocateSession(
        this.editedSession.id,
        this.relocateRequest
      ));
    }

    if (updateObservables.length === 0) {
      this.dialogRef.close({ updatedSession: this.editedSession });
      return;
    }

    forkJoin(updateObservables).pipe(
      finalize(() => this.isSaving = false)
    ).subscribe({
      next: () => {
        this.snackBar.open("تم تحديث الحصة بنجاح", "إغلاق", { duration: 3000 });
        this.dialogRef.close({ 
          updatedSession: this.editedSession,
          shouldRefresh: true // Add this flag
        });
      },
      error: (err) => {
        this.snackBar.open("فشل في تحديث الحصة: " + (err.error?.message || err.message), "إغلاق", { duration: 5000 });
      }
    });
}
  private removeTeacherAssignment(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.timetableService.removeTeacherFromSession(this.editedSession.id)
        .pipe(
          catchError(err => {
            console.error('Error removing teacher:', err);
            this.snackBar.open("فشل في إزالة المعلم", "إغلاق", { duration: 3000 });
            reject(err);
            return throwError(() => err);
          })
        )
        .subscribe({
          next: (session) => {
            this.editedSession.teacherId = undefined;
            this.editedSession.teacherName = undefined;
            this.snackBar.open("تم إزالة المعلم بنجاح", "إغلاق", { duration: 3000 });
            resolve();
          },
          error: (err) => reject(err)
        });
    });
  }

  private proceedWithLocationChanges(): void {
    if (this.hasLocationChanges()) {
      this.checkLocationConflicts().then(hasConflicts => {
        this.isSaving = false;
        if (hasConflicts) {
          this.dialogRef.close({
            updatedSession: this.editedSession,
            conflicts: this.lastConflicts
          });
        } else {
          this.executeChanges();
        }
      });
    } else {
      this.isSaving = false;
      this.executeChanges();
    }
  }

  public get hasChangesValue(): boolean {
    return this.hasChanges();
  }

  private hasChanges(): boolean {
    const now = Date.now();
    if (this.lastChangesCheck && now - this.lastChangesCheck.timestamp < 500) {
      return this.lastChangesCheck.result;
    }

    const teacherChanged = (this.editedSession.teacherId ?? null) !== (this.data.session.teacherId ?? null);
    const locationChanged = (
      this.relocateRequest.newDay !== this.data.session.day ||
      this.relocateRequest.newTimeSlotId !== this.data.session.timeSlotId ||
      (this.relocateRequest.newRoomId ?? null) !== (this.data.session.roomId ?? null)
    );
    const result = teacherChanged || locationChanged;

    if (!this.lastChangesCheck || this.lastChangesCheck.result !== result) {
      console.log('Checking changes:', {
        teacherIdOriginal: this.data.session.teacherId,
        teacherIdEdited: this.editedSession.teacherId,
        teacherChanged,
        locationChanged,
        relocateRequest: this.relocateRequest,
        originalSession: this.data.session
      });
    }

    this.lastChangesCheck = { result, timestamp: now };
    return result;
  }

  private executeChanges(): void {
    console.log('Executing changes');
    this.debugRequest();
    this.isSaving = true;
    const changes = [];

    if (this.hasLocationChanges()) {
      console.log('Adding location change to execution queue');
      console.log('Relocate request:', this.relocateRequest);

      if (!this.relocateRequest.newRoomId) {
        console.error('Invalid room ID in relocate request');
        this.snackBar.open("خطأ: معرف الغرفة غير صالح", "إغلاق", { duration: 3000 });
        this.isSaving = false;
        return;
      }

      changes.push(
        this.timetableService.relocateSession(this.editedSession.id, this.relocateRequest).pipe(
          catchError(err => {
            console.error('Error relocating session:', err);
            this.snackBar.open("فشل في تغيير مكان/زمان الحصة", "إغلاق", { duration: 3000 });
            return throwError(() => err);
          })
        )
      );
    }

    if (changes.length === 0) {
      console.log('No changes to execute');
      this.dialogRef.close({ updatedSession: this.editedSession });
      return;
    }

    console.log(`Executing ${changes.length} changes`);
    forkJoin(changes).subscribe({
      next: (results) => {
        console.log('All changes executed successfully:', results);
        this.snackBar.open("تم تحديث الحصة بنجاح", "إغلاق", { duration: 3000 });
        if (results && results.length > 0) {
          const lastResult = results[results.length - 1];
          if (lastResult) {
            this.editedSession = { ...lastResult };
          }
        }
        this.isSaving = false;
        this.dialogRef.close({ updatedSession: this.editedSession });
      },
      error: (error) => {
        console.error('Error executing changes:', error);
        this.snackBar.open("فشل في تحديث الحصة", "إغلاق", { duration: 3000 });
        this.isSaving = false;
      },
      complete: () => {
        console.log('Changes execution completed');
        this.isSaving = false;
      }
    });
  }

  private hasLocationChanges(): boolean {
    return (
      this.relocateRequest.newDay !== this.data.session.day ||
      this.relocateRequest.newTimeSlotId !== this.data.session.timeSlotId ||
      this.relocateRequest.newRoomId !== this.data.session.roomId
    );
  }

  private debugRequest(): void {
    console.log('Debug request:');
    console.log('Session ID:', this.editedSession.id);
    console.log('Original session:', this.data.session);
    console.log('Edited session:', this.editedSession);
    console.log('Relocate request:', this.relocateRequest);
  }

  private async checkAllPossibleConflicts(): Promise<boolean> {
    try {
      const checks: Promise<boolean>[] = [];

      if (this.editedSession.teacherId !== this.data.session.teacherId) {
        checks.push(this.checkTeacherConflicts());
      }

      if (this.hasLocationChanges()) {
        checks.push(this.checkLocationConflicts());
      }

      if (checks.length === 0) return false;

      const results = await Promise.all(checks);
      return results.some(hasConflict => hasConflict);
    } catch (error) {
      console.error('Error checking conflicts:', error);
      this.snackBar.open("حدث خطأ أثناء التحقق من التعارضات", "إغلاق", { duration: 3000 });
      return true;
    }
  }

  private async checkTeacherConflicts(): Promise<boolean> {
    try {
      const result = await lastValueFrom(
        this.timetableService.checkSessionConflicts(this.editedSession.id)
      );
      if (result.hasConflicts) {
        this.lastConflicts = [...this.lastConflicts, ...result.conflicts];
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error checking teacher conflicts:', error);
      throw error;
    }
  }

  private async checkLocationConflicts(): Promise<boolean> {
    try {
      const existingSession = this.findSessionInSameSlot();
      if (existingSession) {
        console.log('Found local conflict with session:', existingSession);
        this.lastConflicts.push({
          conflictType: "ROOM_CONFLICT",
          message: `Room already booked by ${existingSession.className || existingSession.classeName}`,
          messageAr: `القاعة محجوزة بالفعل بواسطة ${existingSession.className || existingSession.classeName}`,
          affectedSessionIds: [this.editedSession.id, existingSession.id],
          id: 0,
          severity: 0,
          details: undefined
        });
        return true;
      }

      console.log('Checking conflicts with backend for request:', this.relocateRequest);
      const result = await lastValueFrom(
        this.timetableService.checkMoveConflicts(this.editedSession.id, this.relocateRequest)
      );

      console.log('Backend conflict check result:', result);
      if (result.hasConflicts) {
        this.lastConflicts = [...this.lastConflicts, ...result.conflicts];
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error checking location conflicts:', error);
      throw error;
    }
  }

  private findSessionInSameSlot(): Session | null {
    return this.data.sessions?.find(s =>
      s.day === this.relocateRequest.newDay &&
      s.timeSlotId === this.relocateRequest.newTimeSlotId &&
      s.roomId === this.relocateRequest.newRoomId &&
      s.id !== this.editedSession.id
    ) || null;
  }

  getTimeSlotName(id: number): string {
    const slot = this.data.timeSlots.find((s) => s.id === id);
    return slot ? `${slot.nameAr} (${slot.startTime}-${slot.endTime})` : "غير معروف";
  }

  getRoomName(id?: number): string {
    if (id === undefined || id === null) return "غير معروفة";
    const room = this.data.rooms.find((r) => r.id === id);
    return room ? room.libelle : "غير معروفة";
  }

  getTeacherName(id?: number): string {
    if (!id) return "";
    const teacher = this.data.teachers.find((t) => t.id === id);
    return teacher ? `${teacher.nom} ${teacher.prenom}` : "";
  }

  getDayName(day: string): string {
    const dayTranslations: { [key: string]: string } = {
      'MONDAY': 'الإثنين',
      'TUESDAY': 'الثلاثاء',
      'WEDNESDAY': 'الأربعاء',
      'THURSDAY': 'الخميس',
      'FRIDAY': 'الجمعة',
      'SATURDAY': 'السبت',
      'SUNDAY': 'الأحد'
    };
    return dayTranslations[day.toUpperCase()] || day;
  }

  onRoomChange(newRoomId: number): void {
    console.log('Room changed to:', newRoomId);
    this.relocateRequest.newRoomId = newRoomId;
    this.editedSession.roomId = newRoomId;
    const selectedRoom = this.data.rooms.find(r => r.id === newRoomId);
    if (selectedRoom) {
      this.editedSession.roomName = selectedRoom.libelle;
      console.log('Updated room name to:', selectedRoom.libelle);
    }
  }

  onDayChange(newDay: string): void {
    console.log('Day changed to:', newDay);
    this.relocateRequest.newDay = newDay;
    this.editedSession.day = newDay;
  }

  onTimeSlotChange(newTimeSlotId: number): void {
    console.log('Time slot changed to:', newTimeSlotId);
    this.relocateRequest.newTimeSlotId = newTimeSlotId;
    this.editedSession.timeSlotId = newTimeSlotId;
    const selectedTimeSlot = this.data.timeSlots.find(ts => ts.id === newTimeSlotId);
    if (selectedTimeSlot) {
      this.editedSession.timeSlotName = selectedTimeSlot.nameAr;
      console.log('Updated time slot name to:', selectedTimeSlot.nameAr);
    }
  }

  getEnglishDayName(arabicDay: string): string {
    const reverseTranslations: { [key: string]: string } = {
      'الإثنين': 'MONDAY',
      'الثلاثاء': 'TUESDAY',
      'الأربعاء': 'WEDNESDAY',
      'الخميس': 'THURSDAY',
      'الجمعة': 'FRIDAY',
      'السبت': 'SATURDAY',
      'الأحد': 'SUNDAY'
    };
    return reverseTranslations[arabicDay] || arabicDay;
  }

  compareRoomIds(a: number, b: number) {
    return +a === +b;
  }

  cancel(): void {
    this.dialogRef.close();
  }

  getRoomById(id: number): Room | undefined {
    return this.data.rooms?.find(r => r.id === id);
  }

  private findCorrectRoomId(): number {
    const exactMatch = this.data.rooms.find(r =>
      r.id === this.data.session.roomId &&
      r.libelle === this.data.session.roomName
    );
    if (exactMatch) return exactMatch.id;

    if (this.data.session.roomName) {
      const byName = this.data.rooms.find(r =>
        r.libelle?.toLowerCase() === this.data.session.roomName?.toLowerCase()
      );
      if (byName) return byName.id;
    }

    if (this.data.session.roomId) {
      const byId = this.data.rooms.find(r => r.id === this.data.session.roomId);
      if (byId) return byId.id;
    }

    return this.data.rooms[0]?.id || 0;
  }

  getRoomTypes(): string[] {
    const types = [...new Set(this.data.rooms.map(room => room.type || 'OTHER'))];
    return types.filter(Boolean);
  }

  getRoomTypeLabel(type: string): string {
    switch(type) {
      case 'MOSQUEE': return 'قاعات المسجد';
      case 'ECOLE': return 'قاعات المدرسة';
      case 'OTHER': return 'قاعات أخرى';
      default: return 'قاعات أخرى';
    }
  }

  getRoomsByType(type: string): any[] {
    if (type === 'OTHER') {
      return this.data.rooms.filter(room => !room.type);
    }
    return this.data.rooms.filter(room => room.type === type);
  }

  onTeacherChange(newTeacherId: number | null): void {
    console.log('Teacher changed to:', newTeacherId);
    this.editedSession.teacherId = newTeacherId === null ? undefined : newTeacherId;
    const selectedTeacher = this.data.teachers.find(t => t.id === newTeacherId);
    this.editedSession.teacherName = selectedTeacher ? `${selectedTeacher.nom} ${selectedTeacher.prenom}` : undefined;
  }
}