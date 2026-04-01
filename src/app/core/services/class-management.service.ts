import { Injectable } from "@angular/core"
import  { HttpClient, HttpErrorResponse } from "@angular/common/http"
import {  Observable, throwError } from "rxjs"
import { catchError, map } from "rxjs/operators"
import { environment } from "../../../environments/environment"
import  { LevelService } from "./level.service"

interface TransferClassesResponse {
  availableClasses: ClassInfo[]
  suggestion:
    | "SUCCESS"
    | "NO_CLASSES"
    | "CREATE_NEW_CLASS"
    | "NO_HIGHER_LEVELS"
    | "NO_CURRENT_CLASS"
    | "GENDER_RESTRICTION"
    | "ERROR"
}

export interface Category {
  id: number
  name: string
}

export enum TransferType {
  WITHIN_LEVEL = "WITHIN_LEVEL",
  ELEVATE = "ELEVATE",
}

export interface Level {
  id: number
  name: string
  order: number
  categoryId: number
  categoryName: string
}

export interface ClassInfo {
  id: number
  name: string
  levelId: number
  levelName: string
  levelOrder: number
  categoryId: number
  categoryName: string
  genre?: string
}

export interface CreateClassResponse {
  id: number
  libelle: string
  levelId: number
  genre: string
}

export interface TransferResponse {
  message?: string
  error?: string
}

@Injectable({
  providedIn: "root",
})
export class ClassManagementService {
  private apiUrl = `${environment.apiUrl}/class-management`

  constructor(
    private http: HttpClient,
    private levelService: LevelService,
  ) {}

  private handleError(error: HttpErrorResponse, defaultMessage: string): Observable<never> {
    console.error("Service error:", error)
    let message = defaultMessage

    if (error.error) {
      if (typeof error.error === "string") {
        message = error.error
      } else if (error.error.error) {
        message = error.error.error
      } else if (error.error.message) {
        message = error.error.message
      }
    }

    return throwError(() => ({ error: message, status: error.status }))
  }

  getCategories(): Observable<Category[]> {
    return this.http.get<any[]>(`${this.apiUrl}/categories`).pipe(
      map((categories) =>
        categories.map((cat) => ({
          id: cat.id,
          name: cat.libelle,
        })),
      ),
      catchError((err) => this.handleError(err, "Failed to load categories")),
    )
  }

  createClass(request: { libelle: string; levelId: number; genre?: string }): Observable<CreateClassResponse> {
    console.log("Service: Creating class with request:", request)

    return this.http.post<CreateClassResponse>(`${this.apiUrl}/create-class`, request).pipe(
      map((response) => {
        console.log("Service: Create class response:", response)
        return response
      }),
      catchError((err) => {
        console.error("Service: Create class error:", err)
        return this.handleError(err, "Failed to create class")
      }),
    )
  }

  getLevels(): Observable<Level[]> {
    return this.http.get<any[]>(`${this.apiUrl}/levels`).pipe(
      map((levels) =>
        levels.map((level) => ({
          id: level.id,
          name: level.libelle,
          order: level.ordre,
          categoryId: level.category.id,
          categoryName: level.category.libelle,
        })),
      ),
      catchError((err) => this.handleError(err, "Failed to load levels")),
    )
  }

  getClassesByLevel(levelId: number): Observable<ClassInfo[]> {
    return this.http.get<any[]>(`${this.apiUrl}/level/${levelId}`).pipe(
      map((classes) =>
        classes.map((classe) => ({
          id: classe.id,
          name: classe.libelle,
          levelId: classe.level.id,
          levelName: classe.level.libelle,
          levelOrder: classe.level.ordre,
          categoryId: classe.level.category.id,
          categoryName: classe.level.category.libelle,
          genre: classe.genre,
        })),
      ),
      catchError((err) => this.handleError(err, "Failed to load classes")),
    )
  }

  getAllStudentsWithClasses(academicYear: string): Observable<StudentInClass[]> {
    return this.http
      .get<any[]>(`${this.apiUrl}/students-with-classes`, {
        params: { year: academicYear },
      })
      .pipe(
        map((students) =>
          students.map((student) => ({
            id: student.id,
            nom: student.nom,
            prenom: student.prenom,
            genre: student.genre,
            age: student.age,
            isAdult: student.isAdult,
            phone: student.phone,
            email: student.email,
            classId: student.classId,
            className: student.className,
            levelId: student.levelId,
            levelName: student.levelName,
            levelOrder: student.levelOrder,
            categoryId: student.categoryId,
            categoryName: student.categoryName,
          })),
        ),
        catchError((err) => this.handleError(err, "Failed to load students")),
      )
  }

  getAllClassesWithStudents(academicYear: string): Observable<ClassWithStudents[]> {
    return this.http
      .get<any[]>(`${this.apiUrl}/classes-with-students`, {
        params: { year: academicYear },
      })
      .pipe(
        map((classes) =>
          classes.map((classe) => ({
            classId: classe.classId,
            className: classe.className,
            levelName: classe.levelName,
            levelOrder: classe.levelOrder,
            categoryName: classe.categoryName,
            genre: classe.genre,
            studentCount: classe.studentCount,
            students: classe.students.map((student: any) => ({
              id: student.id,
              nom: student.nom,
              prenom: student.prenom,
              genre: student.genre,
              levelId: student.levelId,
              categoryId: student.categoryId,
            })),
          })),
        ),
        catchError((err) => this.handleError(err, "Failed to load classes with students")),
      )
  }

  getStudentsByClass(classId: number): Observable<any[]> {
    return this.http
      .get<any[]>(`${this.apiUrl}/${classId}/students`)
      .pipe(catchError((err) => this.handleError(err, "Failed to load students by class")))
  }

  transferWithinLevel(studentId: number, newClassId: number): Observable<TransferResponse> {
    console.log("Service: Transfer within level:", { studentId, newClassId })

    return this.http.post<TransferResponse>(`${this.apiUrl}/transfer-within-level`, { studentId, newClassId }).pipe(
      map((response) => {
        console.log("Service: Transfer response:", response)
        return response
      }),
      catchError((err) => {
        console.error("Service: Transfer error:", err)
        return this.handleError(err, "Failed to transfer student")
      }),
    )
  }

  elevateStudent(studentId: number, newClassId: number): Observable<TransferResponse> {
    console.log("Service: Elevate student:", { studentId, newClassId })

    return this.http.post<TransferResponse>(`${this.apiUrl}/elevate-student`, { studentId, newClassId }).pipe(
      map((response) => {
        console.log("Service: Elevate response:", response)
        return response
      }),
      catchError((err) => {
        console.error("Service: Elevate error:", err)
        return this.handleError(err, "Failed to elevate student")
      }),
    )
  }

  // 🔥 NEW METHOD: Pass context to backend
  getAvailableClassesForTransferWithContext(
    studentId: number,
    transferType: TransferType,
    categoryId: number,
    currentClassId: number,
  ): Observable<TransferClassesResponse> {
    console.log("Service: Getting available classes with context:", {
      studentId,
      transferType,
      categoryId,
      currentClassId,
    })

    return this.http
      .get<TransferClassesResponse>(`${this.apiUrl}/available-classes-for-transfer`, {
        params: {
          studentId: studentId.toString(),
          transferType,
          categoryId: categoryId.toString(),
          currentClassId: currentClassId.toString(),
        },
      })
      .pipe(
        map((response) => {
          console.log("Service: Available classes response:", response)
          return response
        }),
        catchError((err) => {
          console.error("Service: Available classes error:", err)
          return this.handleError(err, "Failed to get available classes")
        }),
      )
  }

  // Keep the old method for backward compatibility
  getAvailableClassesForTransfer(studentId: number, transferType: TransferType): Observable<TransferClassesResponse> {
    console.log("Service: Getting available classes for transfer:", { studentId, transferType })

    return this.http
      .get<TransferClassesResponse>(`${this.apiUrl}/available-classes-for-transfer`, {
        params: { studentId: studentId.toString(), transferType },
      })
      .pipe(
        map((response) => {
          console.log("Service: Available classes response:", response)
          return response
        }),
        catchError((err) => {
          console.error("Service: Available classes error:", err)
          return this.handleError(err, "Failed to get available classes")
        }),
      )
  }
}

export interface StudentInClass {
  id: number
  nom: string
  prenom: string
  genre: string | null
  age: number
  isAdult: boolean
  phone?: string
  email?: string
  classId: number
  className: string
  levelId: number
  levelName: string
  levelOrder: number
  categoryId: number
  categoryName: string
}

export interface ClassWithStudents {
  classId: number
  className: string
  levelName: string
  categoryName: string
  levelOrder: number
  genre: string | null
  studentCount: number
  students: StudentInClass[]
}
