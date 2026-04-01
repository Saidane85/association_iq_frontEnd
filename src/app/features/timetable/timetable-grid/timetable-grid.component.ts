import { Component, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { Session, RelocateSessionRequest } from "src/app/core/models/session.models";
import { ClassSession, Room, Teacher, TimeSlot, Timetable } from "src/app/core/models/timetable.model";
import { ConflictDTO } from "src/app/core/models/conflict.model";
import { TimetableManagementService } from "src/app/core/services/timetable-management.service";
import { catchError, finalize, last, switchMap } from "rxjs/operators";
import { concat, forkJoin, of, throwError } from "rxjs";
import { TimetableService } from "src/app/core/services/timetable.service";
import { TimetableStateService } from "src/app/core/services/timetable-state.service";
import { DayService } from "src/app/core/services/day.service"; // ← NEW
import { TimeSlotService } from "src/app/core/services/time-slot.service"; // ← NEW
import { SessionDetailsComponent } from "../session-details/session-details.component";
import { ConflictResolutionDialogComponent } from "../conflict-resolution-dialog/conflict-resolution-dialog.component";

@Component({
  selector: "app-timetable-grid",
  templateUrl: "./timetable-grid.component.html",
  styleUrls: ["./timetable-grid.component.css"],
})
export class TimetableGridComponent implements OnInit {
  timetableId = 0;
  timetable: Timetable | null = null;
  sessions: Session[] = [];
  timeSlots: TimeSlot[] = [];
  days: string[] = [];
  sortedDays: string[] = [];
  rooms: Room[] = [];
  teachers: Teacher[] = [];
  categories: string[] = [];
  filteredSessions: Session[] = [];
  private fetchedRooms: Room[] = [];
  selectedCategory = "";
  selectedDay = "";
  selectedTeacherId: number | null = null;
  viewMode: "day" | "room" = "day";
  isLocked = false;
  isLoading = true;
  gridData: { [key: string]: Session[] } = {};
  noTimetableFound = false;

  private dayOrder: { [key: string]: number } = {
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
    Sunday: 7,
  };

  constructor(
    private route: ActivatedRoute,
    private timetableService: TimetableService,
    private timetableState: TimetableStateService,
    private managementService: TimetableManagementService,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private dayService: DayService, // ← NEW
    private timeSlotService: TimeSlotService // ← NEW
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const idParam = params.get("id");
      if (idParam) {
        this.loadTimetable(+idParam);
      } else {
        this.loadActiveTimetable();
      }
    });
  }

  private loadActiveTimetable(): void {
    const activeTimetableId = this.timetableState.getSelectedTimetableId();
    if (activeTimetableId) {
      this.loadTimetable(activeTimetableId);
    } else {
      this.timetableService.getLatestTimetableId().subscribe((id) => {
        if (id > 0) {
          this.loadTimetable(id);
        } else {
          console.warn("No timetables available");
          this.snackBar.open("لا توجد جداول زمنية متاحة", "إغلاق", { duration: 3000 });
        }
      });
    }
  }

  private loadTimetable(id: number): void {
    this.timetableId = id;
    this.loadTimetableData();
  }

  private findAvailableTimetable(): void {
    this.isLoading = true;
    this.timetableService.getLatestTimetableId().subscribe({
      next: (id) => (id > 0 ? this.loadTimetable(id) : this.handleNoTimetable()),
      error: () => this.handleNoTimetable(),
    });
  }

  private handleNoTimetable(): void {
    this.isLoading = false;
    this.noTimetableFound = true;
    this.showSnackbar("لم يتم العثور على جدول زمني. يرجى إنشاء جدول جديد.");
  }

  private loadTimetableData(): void {
    if (!this.timetableId) {
      this.handleNoTimetable();
      return;
    }

    this.isLoading = true;

    forkJoin({
      teachers: this.timetableService.getTeachers(),
      rooms: this.timetableService.getRooms(),
      timetable: this.timetableService.getTimetable(this.timetableId),
      days: this.dayService.getAllDays(), // ← NEW: Fetch days
      timeSlots: this.timeSlotService.getAllTimeSlots(), // ← NEW: Fetch time slots
    }).subscribe({
      next: ({ teachers, rooms, timetable, days, timeSlots }) => {
        this.teachers = teachers;
        this.fetchedRooms = rooms;
        this.rooms = rooms;
        this.days = days; // ← NEW: Assign API-fetched days
        this.timeSlots = timeSlots; // ← NEW: Assign API-fetched time slots
        this.sortDays(); // Sort days after fetching

        if (!timetable) {
          this.handleNoTimetable();
          return;
        }

        this.timetable = timetable;
        this.isLocked = timetable.locked || false;

        if (timetable.sessions) {
          const convertedSessions = this.convertToSessionFormat(timetable.sessions, rooms, teachers);
          this.processSessions(convertedSessions);
        } else {
          this.showSnackbar("لا توجد حصص في هذا الجدول الزمني");
        }

        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
        this.showSnackbar("فشل في تحميل الجدول الزمني");
      },
    });
  }

  private convertToSessionFormat(classSessions: ClassSession[], rooms: Room[], teachers: Teacher[]): Session[] {
    return classSessions.map((cs) => {
      const room = rooms.find((r) => r.id === cs.roomId);
      const teacher = cs.teacherId ? teachers.find((t) => t.id === cs.teacherId) : undefined;

      const session: Session = {
        id: cs.id,
        day: cs.day,
        timetableId: cs.timetableId,
        timeSlotId: cs.timeSlotId,
        timeSlotName: cs.timeSlotName,
        timeSlotStartTime: cs.timeSlotStartTime,
        timeSlotEndTime: cs.timeSlotEndTime,
        className: cs.className,
        classeName: cs.className,
        roomName: cs.roomName,
        roomId: cs.roomId,
        roomCapacity: room?.capacite,
        roomType: (room as any)?.type,
        mosqueName: (room as any)?.mosquee?.libelle,
        teacherId: cs.teacherId,
        teacherName: cs.teacherName,
        categoryName: cs.categoryName,
        levelName: cs.levelName,
        room: room || {
          id: cs.roomId,
          libelle: cs.roomName,
          name: cs.roomName,
          capacite: 0,
        },
        timeSlot: {
          id: cs.timeSlotId,
          nameAr: cs.timeSlotName || `الحصة ${cs.timeSlotId}`,
          name: cs.timeSlotName || `Slot ${cs.timeSlotId}`,
          startTime: cs.timeSlotStartTime || "",
          endTime: cs.timeSlotEndTime || "",
        },
        hasConflicts: false,
        manualEdit: false,
        teacherAvailable: true,
        categoryDayValid: true,
        roomAllowedForCategory: true,
      };

      return session;
    });
  }

  private processSessions(sessions: Session[]): void {
    this.sessions = this.preprocessSessions(sessions);
    this.filteredSessions = [...this.sessions];
    this.categories = [...new Set(this.sessions.map(s => s.categoryName).filter((c): c is string => !!c))];
    this.updateSessionRoomIds();
    this.buildGridData();
  }

  private updateSessionRoomIds(): void {
    this.sessions.forEach(session => {
      const room = this.rooms.find(r => r.libelle === session.roomName);
      if (room && !session.roomId) {
        session.roomId = room.id;
      }
    });
  }

  private preprocessSessions(sessions: Session[]): Session[] {
    return sessions.map(session => {
      const room = this.fetchedRooms.find(r => 
        r.libelle === session.roomName || 
        r.name === session.roomName
      );
      return {
        ...session,
        classeName: session.className,
        roomId: room?.id || session.roomId || 0,
        roomName: room?.libelle || session.roomName
      };
    });
  }

  private sortDays(): void {
    this.sortedDays = [...this.days].sort((a, b) => 
      (this.dayOrder[a] || 999) - (this.dayOrder[b] || 999)
    );
  }

  buildGridData(): void {
    this.gridData = {};
    if (this.viewMode === "day") {
      this.buildDayViewGrid();
    } else {
      this.buildRoomViewGrid();
    }
  }

  private buildDayViewGrid(): void {
    this.sortedDays.forEach(day => {
      this.timeSlots.forEach(slot => {
        const key = `${day}-${slot.id}`;
        this.gridData[key] = this.filteredSessions.filter(s => 
          s.day === day && s.timeSlotId === slot.id
        );
      });
    });
  }

  private buildRoomViewGrid(): void {
    this.gridData = {};
    this.rooms.forEach(room => {
      this.timeSlots.forEach(slot => {
        const key = `${room.id}-${slot.id}`;
        this.gridData[key] = this.filteredSessions.filter(session => 
          (session.roomId === room.id || session.roomName === room.libelle) &&
          session.timeSlotId === slot.id
        );
      });
    });
  }

  applyFilters(): void {
    let filtered = [...this.sessions];
    if (this.selectedCategory) {
      filtered = filtered.filter(s => s.categoryName === this.selectedCategory);
    }
    if (this.selectedDay) {
      filtered = filtered.filter(s => s.day === this.selectedDay);
    }
    if (this.selectedTeacherId) {
      filtered = filtered.filter(s => s.teacherId === this.selectedTeacherId);
    }
    this.filteredSessions = filtered;
    this.buildGridData();
  }

  resetFilters(): void {
    this.selectedCategory = "";
    this.selectedDay = "";
    this.selectedTeacherId = null;
    this.filteredSessions = [...this.sessions];
    this.buildGridData();
  }

  toggleViewMode(): void {
    this.viewMode = this.viewMode === "day" ? "room" : "day";
    this.buildGridData();
  }

openSessionDetails(session: Session): void {
    if (!this.timetableId) return;
    const dialogRef = this.dialog.open(SessionDetailsComponent, {
      width: "800px",
      data: {
        session: { ...session },
        sessions: this.sessions,
        isLocked: this.isLocked,
        timetableId: this.timetableId,
        rooms: this.rooms,
        days: this.days,
        timeSlots: this.timeSlots,
        teachers: this.teachers,
      },
      disableClose: true
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result?.shouldRefresh) {
        // Refresh the data immediately
        this.loadTimetableData();
      }
      else if (result?.conflicts) {
        this.handleEditConflicts(session, result);
      } 
      else if (result?.updatedSession) {
        this.updateSession(result.updatedSession);
      }
    });
}

  private handleEditConflicts(
    originalSession: Session,
    result: { updatedSession: Session, conflicts: ConflictDTO[] }
  ): void {
    if (!result.conflicts || result.conflicts.length === 0) return;
    const relocateRequest: RelocateSessionRequest = {
      newDay: result.updatedSession.day,
      newTimeSlotId: result.updatedSession.timeSlotId,
      newRoomId: result.updatedSession.roomId || 0,
      force: false
    };

    setTimeout(() => {
      const dialogRef = this.dialog.open(ConflictResolutionDialogComponent, {
        width: '700px',
        height: '500px',
        position: { top: '50px' },
        hasBackdrop: true,
        backdropClass: 'dark-backdrop',
        panelClass: ['conflict-dialog', 'visible-dialog'],
        disableClose: true,
        autoFocus: false,
        data: {
          session: originalSession,
          conflicts: result.conflicts,
          request: relocateRequest,
          timeSlots: this.timeSlots,
          rooms: this.rooms,
          forceOnly: false
        }
      });

      dialogRef.afterClosed().subscribe(resolution => {
        if (resolution?.type === 'force' && resolution?.success) {
          this.showSnackbar('تم تطبيق التغييرات بالقوة');
          this.loadTimetableData();
        } else if (resolution?.type === 'alternative' && resolution?.success) {
          this.showSnackbar('تم تطبيق الخيار البديل بنجاح');
          this.loadTimetableData();
        }
      });
    }, 100);
  }

  debugOpenDialog(): void {
    const sampleSession = this.sessions[0];
    const sampleConflicts: ConflictDTO[] = [{
      conflictType: "ROOM_CONFLICT",
      message: "Debug conflict message",
      messageAr: "رسالة تعارض للتصحيح",
      affectedSessionIds: [sampleSession.id],
      id: 0,
      severity: 0,
      details: undefined
    }];

    this.handleEditConflicts(sampleSession, {
      updatedSession: sampleSession,
      conflicts: sampleConflicts
    });
  }

private updateSession(updatedSession: Session): void {
    this.showSnackbar("جاري تحديث الحصة...", 0);
    const changes = [];
    let hasConflicts = false;

    if (this.hasLocationChanged(updatedSession)) {
      const relocateRequest: RelocateSessionRequest = {
        newDay: updatedSession.day,
        newTimeSlotId: updatedSession.timeSlotId,
        newRoomId: updatedSession.roomId || 0
      };
      changes.push(this.managementService.relocateSession(
        updatedSession.id,
        relocateRequest
      ).pipe(
        catchError(err => {
          let errorMessage = "فشل في تغيير مكان/زمان الحصة";
          if (err.error?.includes("already has a session")) {
            errorMessage = "المعلم لديه حصة أخرى في هذا الوقت";
            hasConflicts = true;
          }
          this.showSnackbar(errorMessage, 5000);
          return throwError(() => err);
        })
      ));
    }

    if (this.hasTeacherChanged(updatedSession)) {
      if (updatedSession.teacherId) {
        // Assign teacher
        changes.push(this.managementService.assignTeacherToSession(
          updatedSession.id, 
          updatedSession.teacherId
        ).pipe(
          catchError(err => {
            let errorMessage = "فشل في تعيين المعلم";
            if (err.error?.includes("already has a session")) {
              errorMessage = `المعلم ${updatedSession.teacherName} لديه حصة أخرى في هذا الوقت`;
              hasConflicts = true;
              this.handleTeacherConflict(updatedSession, err.error);
            }
            this.showSnackbar(errorMessage, 5000);
            return throwError(() => err);
          })
        ));
      } else {
        // Remove teacher
        changes.push(this.managementService.removeTeacherFromSession(
          updatedSession.id
        ).pipe(
          catchError(err => {
            this.showSnackbar("فشل في إزالة المعلم", 5000);
            return throwError(() => err);
          })
        ));
      }
    }

    if (changes.length === 0) {
      this.snackBar.dismiss();
      return;
    }

    concat(...changes).pipe(
      finalize(() => {
        this.snackBar.dismiss();
        // Always refresh data after changes
        this.loadTimetableData();
      }),
      last()
    ).subscribe({
      next: () => {
        this.showSnackbar("تم تحديث الحصة بنجاح");
      },
      error: () => {}
    });
}

  private handleTeacherConflict(session: Session, errorMessage: string): void {
    const conflict: ConflictDTO = {
      id: 0,
      conflictType: "TEACHER_CONFLICT",
      message: errorMessage,
      messageAr: `المعلم ${session.teacherName} لديه حصة أخرى في هذا الوقت`,
      affectedSessionIds: [session.id],
      severity: 1,
      details: undefined
    };

    this.dialog.open(ConflictResolutionDialogComponent, {
      width: '700px',
      data: {
        session: session,
        conflicts: [conflict],
        request: {
          newDay: session.day,
          newTimeSlotId: session.timeSlotId,
          newRoomId: session.roomId || 0
        },
        timeSlots: this.timeSlots,
        rooms: this.rooms
      }
    });
  }

  private hasLocationChanged(updatedSession: Session): boolean {
    const original = this.sessions.find(s => s.id === updatedSession.id);
    return original ? 
      (updatedSession.day !== original.day ||
       updatedSession.timeSlotId !== original.timeSlotId ||
       updatedSession.roomId !== original.roomId) : false;
  }

  private hasTeacherChanged(updatedSession: Session): boolean {
    const original = this.sessions.find(s => s.id === updatedSession.id);
    return original ? updatedSession.teacherId !== original.teacherId : false;
  }

  generateNewTimetable(): void {
    this.isLoading = true;
    this.noTimetableFound = false;

    this.timetableService.generateTimetable().subscribe({
      next: (timetable) => {
        if (timetable?.id) {
          this.timetableId = timetable.id;
          this.showSnackbar("تم إنشاء جدول زمني جديد بنجاح");
          this.loadTimetableData();
        } else {
          this.handleNoTimetable();
        }
      },
      error: () => this.handleNoTimetable()
    });
  }

  getCategoryColors(categoryName: string | undefined): { background: string; border: string; text: string } {
    if (!categoryName) {
      return {
        background: "rgba(255, 245, 157, 0.7)",
        border: "#8bc34a",
        text: "#388e3c",
      };
    }

    switch (categoryName) {
      case "ملة":
        return {
          background: "#8bc34a",
          border: "#388e3c",
          text: "black",
        };
      case "وحدات":
        return {
          background: "#dce775",
          border: "#388e3c",
          text: "black",
        };
      case "تحفيظ":
        return {
          background: "#fff59d",
          border: "#fccf4d",
          text: "black",
        };
      default:
        const hue = this.hashString(categoryName) % 360;
        return {
          background: `hsla(${hue}, 70%, 90%, 0.5)`,
          border: `hsl(${hue}, 70%, 50%)`,
          text: `hsl(${hue}, 70%, 30%)`,
        };
    }
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash);
  }

  private showSnackbar(message: string, duration: number = 3000): void {
    this.snackBar.open(message, "إغلاق", { duration });
  }

  isRoomSchool(room: Room): boolean {
    return this.getRoomType(room) === 'ECOLE';
  }

  isRoomMosque(room: Room): boolean {
    const type = this.getRoomType(room);
    return type === 'MOSQUEE';
  }

  getRoomType(room: Room): string | undefined {
    const type = (room as any).type || (room as any).roomType;
    return type;
  }

  getMosqueName(room: Room): string | undefined {
    const mosqueName = (room as any).mosqueName;
    const mosqueeLibelle = (room as any).mosquee?.libelle;
    return mosqueName || mosqueeLibelle;
  }

  ngAfterViewInit() {
    setTimeout(() => {
      console.log('All rooms:', this.rooms);
      this.rooms.forEach(room => {
        console.log(`Room ${room.id} (${room.libelle}):`, {
          type: (room as any).type,
          roomType: (room as any).roomType,
          mosqueName: (room as any).mosqueName,
          mosquee: (room as any).mosquee,
          isMosque: this.isRoomMosque(room),
          getMosqueName: this.getMosqueName(room)
        });
      });
    }, 1000);
  }
}