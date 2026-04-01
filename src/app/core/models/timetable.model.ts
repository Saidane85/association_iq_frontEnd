import { Session } from './session.models';

export interface Timetable {

  id: number
  generationDate: string
  locked: boolean
  year: string 
  active: boolean
  lastPublished?: string
  status: TimetableStatus 
  sessions?: ClassSession[]
  sessionCount?: number;
  warning?: string;
}
export interface ClassSession {
  id: number
  timetableId: number
  classId: number
  className: string
  roomId: number
  roomName: string
  day: string
  timeSlotId: number
  timeSlotName: string
  timeSlotStartTime: string
  timeSlotEndTime: string
  teacherId?: number
  teacherName?: string
  categoryId: number
  categoryName: string
  levelId: number
  levelName: string
}

export enum TimetableStatus {
DRAFT = "DRAFT",
ARCHIVED = "ARCHIVED",
PUBLISHED = "PUBLISHED",
 
}

export interface TimeSlot {
  id?: number; 
  nameAr: string;
  descriptionAr?: string;
  startTime?: string;
  endTime?: string;
  displayOrder: number;
  isTemporary?: boolean;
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

export interface Teacher {
  id: number;
  nom: string;
  prenom: string;
}