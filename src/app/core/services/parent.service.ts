import { Injectable } from "@angular/core"
import { HttpClient, HttpHeaders } from "@angular/common/http"
import {  Observable, of } from "rxjs"
import { map, catchError, tap } from "rxjs/operators"
import { environment } from "../../../environments/environment"
import  { TimetableService } from "./timetable.service"
import  { AcademicYearService } from "./academic-year.service"

export interface ChildResultDTO {
  id: number
  studentId: number
  studentName: string
  type: "EXAM_RESULT" | "JURY_DECISION" | "GRADUATION"
  academicYear: string
  classId?: number
  className?: string
  examTypeId?: number
  examTypeName?: string
  score?: number
  coefficient?: number
  status?: string
  recordedBy?: string
  verifiedBy?: string
  recordedAt?: string
  verifiedAt?: string
  categoryId?: number
  categoryName?: string
  decision?: string
  comments?: string
  graduationDate?: string
}

export interface CandidateDTO {
  id: number
  firstName: string
  lastName: string
  username: string
  email?: string
  dateNaissance?: string
  telephone?: string
  adresse?: string
  isAdult?: boolean
  status?: string
  classId?: number
  className?: string
  levelName?: string
  categoryName?: string
}

export interface SessionDTO {
  id: number
  day: string
  timeSlotStartTime: string
  timeSlotEndTime: string
  className: string
  teacherName: string
  teacherNameAr?: string
  roomName: string
  levelName?: string
  studentId?: number
  classId: any
}

// NEW: Enhanced DTOs for the new endpoints
export interface ChildWithScheduleDTO {
  childId: number
  firstName: string
  lastName: string
  username: string
  email?: string
  status?: string
  dateNaissance?: string
  telephone?: string
  adresse?: string
  isAdult?: boolean
  classId?: number
  className?: string
  levelName?: string
  categoryName?: string
  sessions: SessionDTO[]
  scheduleMessage?: string
}

export interface ParentScheduleResponseDTO {
  children: ChildWithScheduleDTO[]
  academicYear: string
  globalMessage?: string
  totalSessions: number
}

export interface ProcessedChildResults {
  examResults: ChildResultDTO[]
  juryDecisions: ChildResultDTO[]
  graduations: ChildResultDTO[]
  byChild: Map<
    number,
    {
      childId: number
      childName: string
      classResults: ClassResult[]
    }
  >
}

export interface ClassResult {
  id: number
  childId: number
  childName?: string
  className: string
  categoryName?: string
  academicYear: string
  examResults: ExamResult[]
  juryDecision?: JuryDecision
  averageScore?: number
  weightedAverage?: number
}

export interface ExamResult {
  id: number
  score: number
  coefficient: number
  status: string
  examTypeName: string
  className: string
  academicYear: string
  recordedAt: string
}

export interface JuryDecision {
  decision: string
  comments?: string
  totalScore?: number
}

@Injectable({
  providedIn: "root",
})
export class ParentService {
  private apiUrl = `${environment.apiUrl}`

  constructor(
    private http: HttpClient,
    private timetableService: TimetableService,
    private academicYearService: AcademicYearService,
  ) {}

  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    })
  }

  getChildren(): Observable<CandidateDTO[]> {
    return this.http
      .get<CandidateDTO[]>(`${this.apiUrl}/parents/children`, {
        headers: this.getHeaders(),
      })
      .pipe(
        catchError((err) => {
          console.error("Error fetching children:", err)
          return of([])
        }),
      )
  }
// Add this new method to your service
debugChildrenWithSchedules(response: ParentScheduleResponseDTO): void {
  console.group('[DATA CONSISTENCY DEBUG]');
  
  // 1. Log basic response info
  console.log('Academic Year:', response.academicYear);
  console.log('Total Children:', response.children.length);
  console.log('Total Sessions:', response.totalSessions);

  // 2. Log each child with their sessions
  response.children.forEach(child => {
    console.group(`Child ${child.childId}: ${child.firstName} ${child.lastName}`);
    console.log('Class:', child.className);
    console.log('Level:', child.levelName);
    console.log('Sessions Count:', child.sessions.length);
    
    // Log first 3 sessions as sample
    child.sessions.slice(0, 3).forEach(session => {
      console.log(`Session ${session.id}:`, {
        day: session.day,
        time: `${session.timeSlotStartTime}-${session.timeSlotEndTime}`,
        class: session.className,
        teacher: session.teacherName,
        room: session.roomName
      });
    });
    
    if (child.sessions.length > 3) {
      console.log(`...and ${child.sessions.length - 3} more sessions`);
    }
    
    console.groupEnd();
  });

  console.groupEnd();
}
  getChildrenResults(academicYear?: string): Observable<ProcessedChildResults> {
    const endpoint = `${this.apiUrl}/parents/children-results${academicYear ? `?academicYear=${academicYear}` : ""}`

    return this.http
      .get<ChildResultDTO[]>(endpoint, {
        headers: this.getHeaders(),
      })
      .pipe(
        map((results) => this.processChildrenResults(results)),
        catchError((err) => {
          console.error("Error fetching children results:", err)
          return of(this.getEmptyResults())
        }),
      )
  }

  // NEW: Enhanced method using the new backend endpoint
getChildrenWithSchedules(): Observable<ParentScheduleResponseDTO> {
  return this.http.get<ParentScheduleResponseDTO>(`${this.apiUrl}/parents/children-schedules`, {
    headers: this.getHeaders(),
  }).pipe(
    tap(response => {
      this.debugChildrenWithSchedules(response); // <-- Add this line
    }),
    catchError(err => {
      console.error('Error fetching schedules:', err);
      return of({
        children: [],
        academicYear: '',
        globalMessage: 'Error loading schedules',
        totalSessions: 0,
      });
    })
  );
}

  // NEW: Get schedule for a specific child
  getChildSchedule(childId: number): Observable<ChildWithScheduleDTO> {
    return this.http
      .get<ChildWithScheduleDTO>(`${this.apiUrl}/parents/child/${childId}/schedule`, {
        headers: this.getHeaders(),
      })
      .pipe(
        catchError((err) => {
          console.error("Error fetching child schedule:", err)
          return of({
            childId: childId,
            firstName: "",
            lastName: "",
            username: "",
            sessions: [],
            scheduleMessage: "Error loading schedule",
          })
        }),
      )
  }

  // UPDATED: Enhanced schedule method that uses the new backend
  getChildrenSchedule(): Observable<{ schedule: SessionDTO[]; message: string | null }> {
    return this.getChildrenWithSchedules().pipe(
      map((response: ParentScheduleResponseDTO) => {
        if (response.globalMessage) {
          return { schedule: [], message: response.globalMessage }
        }

        // Flatten all sessions from all children
        const allSessions: SessionDTO[] = []
        response.children.forEach((child) => {
          child.sessions.forEach((session) => {
            // Ensure studentId is set for filtering
            session.studentId = child.childId
            allSessions.push(session)
          })
        })

        return {
          schedule: allSessions,
          message: allSessions.length === 0 ? "No sessions found" : null,
        }
      }),
      catchError((err) => {
        console.error("Error in getChildrenSchedule:", err)
        return of({ schedule: [], message: "Error loading schedule" })
      }),
    )
  }

  // Keep the old method for backward compatibility
  getChildrenScheduleById(timetableId: number): Observable<{ schedule: SessionDTO[]; message: string | null }> {
    return this.http
      .get<SessionDTO[]>(`${this.apiUrl}/parents/schedule/${timetableId}`, { headers: this.getHeaders() })
      .pipe(
        map((sessions) => ({ schedule: sessions, message: null })),
        catchError(() => of({ schedule: [], message: "Error fetching schedule" })),
      )
  }

  private processChildrenResults(results: ChildResultDTO[]): ProcessedChildResults {
    const examResults = results.filter((r) => r.type === "EXAM_RESULT" && r.status === "APPROVED")
    const juryDecisions = results.filter((r) => r.type === "JURY_DECISION")
    const graduations = results.filter((r) => r.type === "GRADUATION")

    const byChild = new Map<
      number,
      {
        childId: number
        childName: string
        classResults: ClassResult[]
      }
    >()

    results.forEach((result) => {
      const childId = result.studentId
      const childName = result.studentName

      if (!byChild.has(childId)) {
        byChild.set(childId, {
          childId,
          childName,
          classResults: [],
        })
      }

      const childData = byChild.get(childId)!
      let classResult = childData.classResults.find(
        (cr) =>
          cr.className === (result.className || result.categoryName || "عام") &&
          cr.academicYear === result.academicYear,
      )

      if (!classResult) {
        classResult = {
          id: childData.classResults.length + 1,
          childId,
          childName,
          className: result.className || result.categoryName || "عام",
          categoryName: result.categoryName,
          academicYear: result.academicYear,
          examResults: [],
          juryDecision: undefined,
          averageScore: 0,
          weightedAverage: 0,
        }
        childData.classResults.push(classResult)
      }

      switch (result.type) {
        case "EXAM_RESULT":
          if (result.status === "APPROVED") {
            classResult.examResults.push({
              id: result.id,
              score: result.score || 0,
              coefficient: result.coefficient || 1,
              status: result.status || "",
              examTypeName: result.examTypeName || "امتحان",
              className: result.className || "",
              academicYear: result.academicYear,
              recordedAt: result.recordedAt || "",
            })
          }
          break

        case "JURY_DECISION":
          classResult.juryDecision = {
            decision: result.decision || "",
            comments: result.comments,
            totalScore: result.score,
          }
          break
      }
    })

    byChild.forEach((childData) => {
      childData.classResults.forEach((classResult) => {
        if (classResult.examResults.length > 0) {
          const total = classResult.examResults.reduce((sum, exam) => sum + exam.score * exam.coefficient, 0)
          const totalCoefficients = classResult.examResults.reduce((sum, exam) => sum + exam.coefficient, 0)

          classResult.averageScore = total / classResult.examResults.length
          classResult.weightedAverage = totalCoefficients > 0 ? total / totalCoefficients : 0
        }
      })
    })

    return {
      examResults,
      juryDecisions,
      graduations,
      byChild,
    }
  }

  private getEmptyResults(): ProcessedChildResults {
    return {
      examResults: [],
      juryDecisions: [],
      graduations: [],
      byChild: new Map(),
    }
  }
}
