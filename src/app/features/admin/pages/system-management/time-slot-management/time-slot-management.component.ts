import { Component, OnInit } from '@angular/core';
import { TimeSlotService } from '../../../../../core/services/time-slot.service';
import { TimeSlot } from '../../../../../core/models/time-slot.model';

@Component({
  selector: 'app-time-slot-management',
  templateUrl: './time-slot-management.component.html',
  styleUrls: ['./time-slot-management.component.scss']
})
export class TimeSlotManagementComponent implements OnInit {
  timeSlots: TimeSlot[] = [];
  selectedTimeSlot: TimeSlot | null = null;
  newTimeSlot: TimeSlot = { nameAr: '', startTime: '', endTime: '', displayOrder: 0 }; // Updated to include startTime and endTime
  isLoading = false;

  constructor(private timeSlotService: TimeSlotService) { }

  ngOnInit(): void {
    this.loadTimeSlots();
  }

  loadTimeSlots(): void {
    this.isLoading = true;
    this.timeSlotService.getAllTimeSlots().subscribe(
      slots => {
        this.timeSlots = slots;
        this.isLoading = false;
      },
      error => {
        console.error('Error loading time slots', error);
        this.isLoading = false;
      }
    );
  }

  createTimeSlot(): void {
    this.isLoading = true;
    this.timeSlotService.createTimeSlot(this.newTimeSlot).subscribe(
      slot => {
        this.timeSlots.push(slot);
        this.newTimeSlot = { nameAr: '', startTime: '', endTime: '', displayOrder: 0 }; // Reset the new time slot
        this.isLoading = false;
      },
      error => {
        console.error('Error creating time slot', error);
        this.isLoading = false;
      }
    );
  }

  updateTimeSlot(): void {
    if (this.selectedTimeSlot && this.selectedTimeSlot.id !== undefined) {
      this.isLoading = true;
      this.timeSlotService.updateTimeSlot(this.selectedTimeSlot.id, this.selectedTimeSlot).subscribe(
        updatedSlot => {
          const index = this.timeSlots.findIndex(slot => slot.id === updatedSlot.id);
          this.timeSlots[index] = updatedSlot;
          this.selectedTimeSlot = null; // Clear selection after update
          this.isLoading = false;
        },
        error => {
          console.error('Error updating time slot', error);
          this.isLoading = false;
        }
      );
    } else {
      console.error('Selected time slot ID is undefined');
    }
  }

  deleteTimeSlot(id: number): void {
    this.isLoading = true;
    this.timeSlotService.deleteTimeSlot(id).subscribe(
      () => {
        this.timeSlots = this.timeSlots.filter(slot => slot.id !== id);
        this.isLoading = false;
      },
      error => {
        console.error('Error deleting time slot', error);
        this.isLoading = false;
      }
    );
  }

  selectTimeSlot(slot: TimeSlot): void {
    this.selectedTimeSlot = { ...slot }; // Create a copy for editing
  }

  clearSelection(): void {
    this.selectedTimeSlot = null;
  }
} 