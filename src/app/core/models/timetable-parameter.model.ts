export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

export interface CategoryDTO {
  id: number;
  libelle: string;
}

export interface Room {
  name: string;
  id: number;
  libelle: string;
  capacite?: number;
  type?: "MOSQUEE" | "ECOLE";
  mosquee?: {
    libelle: string;
  };
}
export interface TimeSlot {
  id: number;
  nameAr: string;
  startTime: string;
  endTime: string;
  displayOrder: number;
  isTemporary?: boolean;
}

export interface RoomRestriction {
  roomId: number;
  allowed: boolean;
}

export interface DayRestriction {
  day: string;
  allowed: boolean;
}

export interface TimeSlotRestriction {
  timeSlotId: number;
  allowed: boolean;
}

export interface TimetableRestrictions {
  roomRestrictions: RoomRestriction[];
  dayRestrictions: DayRestriction[];
  timeSlotRestrictions: TimeSlotRestriction[];
}

export interface RestrictionsRequest {
  allowedRoomIds: number[];
  allowedDays: string[];
  allowedTimeSlotIds: number[];
}