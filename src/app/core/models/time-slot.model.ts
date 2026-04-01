export interface TimeSlot {
  id?: number; 
  nameAr: string;
  descriptionAr?: string;
  startTime?: string;
  endTime?: string;
  displayOrder: number;
  isTemporary?: boolean;
} 