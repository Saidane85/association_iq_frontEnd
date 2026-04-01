export interface ClassSession {
    id: number;
    day: string;
    timeSlotName: string;       
    timeSlotStartTime: string;
    timeSlotEndTime: string;
    className: string;          
    roomName: string;          
    teacherName?: string;       
    
  }