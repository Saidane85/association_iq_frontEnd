import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TimetableParameterService } from 'src/app/core/services/timetable-parameter.service';
import { TimetableService } from 'src/app/core/services/timetable.service';
import { TimeSlotService } from 'src/app/core/services/time-slot.service';
import { CategoryService } from 'src/app/core/services/category.service';
import { CategoryDTO, Room, TimeSlot, TimetableRestrictions, RestrictionsRequest } from 'src/app/core/models/timetable-parameter.model';

type PendingChanges = {
  timeSlots: Record<number, boolean>;
  days: Record<string, boolean>;
  rooms: Record<number, boolean>;
};

@Component({
  selector: 'app-timetable-parameters',
  templateUrl: './timetable-parameters.component.html',
  styleUrls: ['./timetable-parameters.component.scss']
})
export class TimetableParametersComponent implements OnInit {
  categories: CategoryDTO[] = [];
  rooms: Room[] = [];
  timeSlots: TimeSlot[] = [];
  selectedCategoryId: number | null = null;
  
  // Current restrictions from server
  timeSlotRestrictions: Record<number, boolean> = {};
  dayRestrictions: Record<string, boolean> = {};
  roomRestrictions: Record<number, boolean> = {};
  
  // Pending changes organized by category
  categoryPendingChanges: Record<number, PendingChanges> = {};
  
  hasPendingChanges = false;
  daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  constructor(
    private parameterService: TimetableParameterService,
    private timetableService: TimetableService,
    private timeSlotService: TimeSlotService,
    private categoryService: CategoryService,
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<TimetableParametersComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { year: string }
  ) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        if (categories.length > 0) {
          this.selectedCategoryId = categories[0].id;
          this.loadRooms();
          this.loadTimeSlots();
          this.loadRestrictions();
        }
      },
      error: (error) => {
        this.showError('Failed to load categories', error);
      }
    });
  }

loadRooms(): void {
  this.timetableService.getRooms().subscribe({
    next: (rooms: Room[]) => {
      this.rooms = rooms.map(room => {
        // Liste des motifs indiquant une mosquée
        const mosquePatterns = [
          'طس',         // Pour طس1, طس2, etc.
          'مسجد',       // Mot arabe pour mosquée
          'mosque',     // Mot anglais
          'الهداية',    // Ex: الهداية01
          'الكرامة',    // Ex: الكرامة أرضي
          'التوبة'      // Ex: التوبة
        ];

        // Vérifie si le libelle contient un de ces motifs
        const isMosque = mosquePatterns.some(pattern => 
          room.libelle.includes(pattern)
        );

        return {
          ...room,
          type: isMosque ? 'MOSQUEE' : 'ECOLE',
          capacite: room.capacite || 0
        };
      });

      // Pour debug : affiche les mosquées détectées
      const mosquees = this.rooms.filter(r => r.type === 'MOSQUEE');
      console.log('Mosquées détectées:', mosquees.map(m => m.libelle));
    },
    error: (error) => console.error('Erreur:', error)
  });
}
  
  loadTimeSlots(): void {
    this.timeSlotService.getAllTimeSlots().subscribe({
      next: (timeSlots) => {
        // Ensure all time slots have required properties
        this.timeSlots = timeSlots.map(slot => ({
          ...slot,
          id: slot.id ?? -1, // Default ID if undefined
          name: slot.nameAr ?? `Slot ${slot.displayOrder}`,
          startTime: slot.startTime ?? '',
          endTime: slot.endTime ?? ''
        }));
        this.loadRestrictions();
      },
      error: (error) => {
        this.showError('Failed to load time slots', error);
      }
    });
  }

  loadRestrictions(): void {
    if (!this.selectedCategoryId) return;

    this.parameterService.getRestrictions(this.selectedCategoryId).subscribe({
      next: (restrictions) => {
        // Reset current restrictions
        this.timeSlotRestrictions = {};
        this.dayRestrictions = {};
        this.roomRestrictions = {};

        // Initialize restrictions from server
        this.timeSlots.forEach(slot => {
          const restriction = restrictions.timeSlotRestrictions.find(r => r.timeSlotId === slot.id);
          this.timeSlotRestrictions[slot.id] = restriction ? restriction.allowed : false;
        });

        this.daysOfWeek.forEach(day => {
          const restriction = restrictions.dayRestrictions.find(r => r.day === day);
          this.dayRestrictions[day] = restriction ? restriction.allowed : false;
        });

        this.rooms.forEach(room => {
          const restriction = restrictions.roomRestrictions.find(r => r.roomId === room.id);
          this.roomRestrictions[room.id] = restriction ? restriction.allowed : false;
        });

        // Initialize empty pending changes if they don't exist
        if (this.selectedCategoryId !== null && !this.categoryPendingChanges[this.selectedCategoryId]) {
          this.categoryPendingChanges[this.selectedCategoryId] = {
            timeSlots: {},
            days: {},
            rooms: {}
          };
        }

        this.checkForPendingChanges();
      },
      error: (error) => {
        this.showError('Failed to load restrictions', error);
      }
    });
  }

  onCategoryChange(categoryId: number): void {
    if (this.hasPendingChanges) {
      if (confirm('You have unsaved changes. Discard changes and switch category?')) {
        this.selectedCategoryId = categoryId;
        this.loadRestrictions();
      } else {
        // Revert the selection
        const currentCategory = this.categories.find(c => c.id === this.selectedCategoryId);
        this.selectedCategoryId = currentCategory ? currentCategory.id : null;
      }
    } else {
      this.selectedCategoryId = categoryId;
      this.loadRestrictions();
    }
  }

  toggleTimeSlotRestriction(timeSlotId: number): void {
    if (!this.selectedCategoryId) return;
    
    this.ensureCategoryPendingChangesExists();
    
    const pendingChanges = this.categoryPendingChanges[this.selectedCategoryId];
    const currentPending = pendingChanges.timeSlots[timeSlotId];
    const currentSaved = this.timeSlotRestrictions[timeSlotId];
    
    pendingChanges.timeSlots[timeSlotId] = 
      currentPending !== undefined ? !currentPending : !currentSaved;
    
    this.checkForPendingChanges();
  }

  toggleDayRestriction(day: string): void {
    if (!this.selectedCategoryId) return;
    
    this.ensureCategoryPendingChangesExists();
    
    const pendingChanges = this.categoryPendingChanges[this.selectedCategoryId];
    const currentPending = pendingChanges.days[day];
    const currentSaved = this.dayRestrictions[day];
    
    pendingChanges.days[day] = 
      currentPending !== undefined ? !currentPending : !currentSaved;
    
    this.checkForPendingChanges();
  }

  toggleRoomRestriction(roomId: number): void {
    if (!this.selectedCategoryId) return;
    
    this.ensureCategoryPendingChangesExists();
    
    const pendingChanges = this.categoryPendingChanges[this.selectedCategoryId];
    const currentPending = pendingChanges.rooms[roomId];
    const currentSaved = this.roomRestrictions[roomId];
    
    pendingChanges.rooms[roomId] = 
      currentPending !== undefined ? !currentPending : !currentSaved;
    
    this.checkForPendingChanges();
  }

saveChanges(): void {
    if (!this.selectedCategoryId || !this.hasPendingChanges) {
        this.snackBar.open('No changes to save', 'Close', { duration: 3000 });
        return;
    }

    const pending = this.categoryPendingChanges[this.selectedCategoryId];
    if (!pending) return;

    // Include all current restrictions, merging pending changes
    const request: RestrictionsRequest = {
        allowedRoomIds: this.rooms.map(room => ({
            id: room.id,
            allowed: pending.rooms[room.id] !== undefined ? pending.rooms[room.id] : this.roomRestrictions[room.id]
        })).filter(r => r.allowed).map(r => r.id),
        allowedDays: this.daysOfWeek.map(day => ({
            day,
            allowed: pending.days[day] !== undefined ? pending.days[day] : this.dayRestrictions[day]
        })).filter(d => d.allowed).map(d => d.day),
        allowedTimeSlotIds: this.timeSlots.map(slot => ({
            id: slot.id,
            allowed: pending.timeSlots[slot.id] !== undefined ? pending.timeSlots[slot.id] : this.timeSlotRestrictions[slot.id]
        })).filter(s => s.allowed).map(s => s.id)
    };

    console.log('Saving restrictions:', request); // Log for debugging
    this.parameterService.updateRestrictions(this.selectedCategoryId, request).subscribe({
        next: () => {
            // Update local state
            Object.keys(pending.timeSlots).forEach(id => {
                const numId = Number(id);
                this.timeSlotRestrictions[numId] = pending.timeSlots[numId];
            });
            Object.keys(pending.days).forEach(day => {
                this.dayRestrictions[day] = pending.days[day];
            });
            Object.keys(pending.rooms).forEach(id => {
                const numId = Number(id);
                this.roomRestrictions[numId] = pending.rooms[numId];
            });

            // Delete pending changes for the current category
            delete this.categoryPendingChanges[this.selectedCategoryId!]; // Use non-null assertion since we checked above

            this.hasPendingChanges = false;
            this.snackBar.open('Changes saved successfully', 'Close', { duration: 3000 });
        },
        error: (error) => {
            console.error('Error saving restrictions:', error);
            this.showError('Failed to save changes', error);
        }
    });
}


generateTimetable(): void {
  if (Object.keys(this.categoryPendingChanges).length > 0) {
    this.snackBar.open('Please save or cancel pending changes for all categories before generating the timetable', 'Close', { duration: 3000 });
    return;
  }

  // Close dialog and signal timetable generation
  this.dialogRef.close({ generate: true });
}


  cancelChanges(): void {
    if (this.selectedCategoryId) {
      // Clear pending changes for current category
      this.categoryPendingChanges[this.selectedCategoryId] = {
        timeSlots: {},
        days: {},
        rooms: {}
      };
      this.hasPendingChanges = false;
    }
    this.dialogRef.close({ generate: false });
  }

  resetAllRestrictions(): void {
    if (this.selectedCategoryId && confirm('Are you sure you want to reset all restrictions for this category?')) {
      this.parameterService.resetRestrictions(this.selectedCategoryId).subscribe({
        next: () => {
          this.loadRestrictions();
          this.snackBar.open('Restrictions reset successfully', 'Close', { duration: 3000 });
        },
        error: (error) => {
          this.showError('Failed to reset restrictions', error);
        }
      });
    }
  }

  getPendingValue(type: 'timeSlots' | 'days' | 'rooms', id: number | string): boolean {
    if (!this.selectedCategoryId) return false;
    
    const pendingChanges = this.categoryPendingChanges[this.selectedCategoryId];
    if (!pendingChanges) return false;

    const pendingValue = type === 'days' 
      ? pendingChanges[type][id as string]
      : pendingChanges[type][id as number];
      
    if (pendingValue !== undefined) {
      return pendingValue;
    }
    if (type === 'timeSlots') {
      return this.timeSlotRestrictions[id as number];
    } else if (type === 'rooms') {
      return this.roomRestrictions[id as number];
    } else if (type === 'days') {
      return this.dayRestrictions[id as string];
    }
    return false;
  }

  getDayName(day: string): string {
    const dayNames: Record<string, string> = {
      Monday: 'Monday',
      Tuesday: 'Tuesday',
      Wednesday: 'Wednesday',
      Thursday: 'Thursday',
      Friday: 'Friday',
      Saturday: 'Saturday',
      Sunday: 'Sunday'
    };
    return dayNames[day] || day;
  }

getRoomType(room: Room): string {
  // Vérification plus robuste
  return room.type === 'MOSQUEE' ? 'مسجد' : 'مدرسة';
}

getRoomIcon(room: Room): string {
  return room.type === 'MOSQUEE' ? 'mosque' : 'meeting_room';
}
  private ensureCategoryPendingChangesExists(): void {
    if (this.selectedCategoryId && !this.categoryPendingChanges[this.selectedCategoryId]) {
      this.categoryPendingChanges[this.selectedCategoryId] = {
        timeSlots: {},
        days: {},
        rooms: {}
      };
    }
  }

  private checkForPendingChanges(): void {
    if (!this.selectedCategoryId) {
      this.hasPendingChanges = false;
      return;
    }

    const pending = this.categoryPendingChanges[this.selectedCategoryId];
    if (!pending) {
      this.hasPendingChanges = false;
      return;
    }

    this.hasPendingChanges = 
      Object.keys(pending.timeSlots).length > 0 ||
      Object.keys(pending.days).length > 0 ||
      Object.keys(pending.rooms).length > 0;
  }

  private getIdsWithChanges(pending: Record<number, boolean>, current: Record<number, boolean>): number[] {
    return Object.entries(pending)
      .filter(([id, value]) => value !== current[Number(id)])
      .map(([id]) => Number(id));
  }

  private getDaysWithChanges(pending: Record<string, boolean>, current: Record<string, boolean>): string[] {
    return Object.entries(pending)
      .filter(([day, value]) => value !== current[day])
      .map(([day]) => day);
  }

  private showError(message: string, error: any): void {
    this.snackBar.open(message, 'Close', { duration: 3000 });
    console.error(message, error);
  }
}