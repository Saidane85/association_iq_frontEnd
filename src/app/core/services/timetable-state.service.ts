import { Injectable } from "@angular/core"
import { BehaviorSubject } from "rxjs"
import { map } from "rxjs/operators"
import type { Timetable } from "../models/timetable.model"

@Injectable({
  providedIn: "root",
})
export class TimetableStateService {
  // Current selections
  private selectedYearSubject = new BehaviorSubject<string | null>(null)
  private selectedTimetableSubject = new BehaviorSubject<Timetable | null>(null)
  private availableTimetablesSubject = new BehaviorSubject<Timetable[]>([])

  // Public observables
  selectedYear$ = this.selectedYearSubject.asObservable()
  selectedTimetable$ = this.selectedTimetableSubject.asObservable()
  availableTimetables$ = this.availableTimetablesSubject.asObservable()

  // Computed observables
  timetablesForSelectedYear$ = this.selectedYear$.pipe(map((year) => (year ? this.getTimetablesForYear(year) : [])))

  constructor() {
    this.loadFromStorage()
  }

  // Year management
  setSelectedYear(year: string): void {
    this.selectedYearSubject.next(year)
    // Clear timetable selection when year changes
    this.selectedTimetableSubject.next(null)
    this.saveToStorage()
  }

  getSelectedYear(): string | null {
    return this.selectedYearSubject.value
  }

  // Timetable management
  setSelectedTimetable(timetable: Timetable): void {
    this.selectedTimetableSubject.next(timetable)
    // Auto-set year if not set
    if (!this.selectedYearSubject.value) {
      this.selectedYearSubject.next(timetable.year)
    }
    this.saveToStorage()
  }

  getSelectedTimetable(): Timetable | null {
    return this.selectedTimetableSubject.value
  }

  getSelectedTimetableId(): number | null {
    return this.selectedTimetableSubject.value?.id || null
  }

  // Available timetables management
  setAvailableTimetables(timetables: Timetable[]): void {
    this.availableTimetablesSubject.next(timetables)
  }

  getTimetablesForYear(year: string): Timetable[] {
    return this.availableTimetablesSubject.value.filter((t) => t.year === year)
  }

  // Persistence
  private saveToStorage(): void {
    const year = this.selectedYearSubject.value
    const timetable = this.selectedTimetableSubject.value

    if (year) {
      localStorage.setItem("selectedAcademicYear", year)
    }
    if (timetable) {
      localStorage.setItem("selectedTimetableId", timetable.id.toString())
    }
  }

  private loadFromStorage(): void {
    const savedYear = localStorage.getItem("selectedAcademicYear")
    const savedTimetableId = localStorage.getItem("selectedTimetableId")

    if (savedYear) {
      this.selectedYearSubject.next(savedYear)
    }
    // We'll restore timetable selection after timetables are loaded
  }

  // Call this after loading timetables to restore selection
  restoreSelection(): void {
    const savedTimetableId = localStorage.getItem("selectedTimetableId")
    if (savedTimetableId) {
      const timetable = this.availableTimetablesSubject.value.find(
        (t) => t.id === Number.parseInt(savedTimetableId, 10),
      )
      if (timetable) {
        this.setSelectedTimetable(timetable)
      }
    }
  }
}
