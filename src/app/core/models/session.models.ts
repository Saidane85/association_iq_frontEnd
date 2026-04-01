import { ConflictDTO } from './conflict.model';

export interface Session {
    room: any;
    timeSlot: any;
    id: number;
    day: string;
    timeSlotId: number;
    timeSlotName: string;
    timeSlotStartTime?: string;
    timeSlotEndTime?: string;
    className: string;  // Note: API uses className, not classeName
    classStudentCount?: number;
    levelName?: string;
    roomName: string;
    roomCapacity?: number;
    roomType?: string;
    mosqueName?: string; 
    teacherName?: string;
    teacherNameAr?: string;
    categoryName?: string;
    teacherId?: number;
    timetableId: number;
    hasConflicts?: boolean;
    manualEdit?: boolean;
    teacherAvailable?: boolean;
    categoryDayValid?: boolean;
    roomAllowedForCategory?: boolean;
    
    // Add these properties for compatibility with our component
    classeName?: string;  // Alias for className
    roomId?: number;      // We'll need to derive this
  }
  export interface RelocateSessionRequest {
    newDay: string;
    newTimeSlotId: number;
    newRoomId: number;
    force?: boolean;   // This is required by your backend
  }
  
  export interface SessionSwapRequest {
    session1Id: number;
    session2Id: number;
  }
  export interface ApplyAlternativeRequest extends RelocateSessionRequest {
    // You can add additional properties here if needed
    // For now it's the same as RelocateSessionRequest
  }

export interface BulkActionRequest {
  sessionIds: number[];
  newDay?: string;
  newTimeSlotId?: number;
  newRoomId?: number;
}

export interface BulkTeacherAssignmentRequest {
  sessionIds: number[];
  teacherId: number;
}

export interface ConstraintOverrideRequest {
  sessionId: number;
  constraintTypes: string[];
  reason: string;
}

export interface SessionSwapResult {
  success: boolean;
  message: string;
  session1?: Session;
  session2?: Session;
  conflicts?: ConflictDTO[];
}

export interface BulkActionResult {
  success: boolean;
  message: string;
  successfulOperations: number;
  failedOperations: number;
  details: {
    sessionId: number;
    success: boolean;
    message: string;
  }[];
}