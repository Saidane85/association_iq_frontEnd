export interface Category {
  id: number
  libelle: string
  ageMin: number
  active: boolean
}

export interface Level {
  id: number
  libelle: string
  category: Category
  ordre: number
  isTerminal: boolean
}

export interface Classe {
  id: number
  libelle: string
  level: Level
  genre?: string
}

export interface Condidat {
  id: number
  firstName: string
  lastName: string
  dateOfBirth: string
  genre: string
  isAdult: boolean
}

export interface CondidatClasse {
  id: number
  condidat: Condidat
  classe: Classe
  year: string
}

export interface ClassResponse {
  id: number
  libelle: string
  levelId: number
  genre?: string
}

export interface CreateClassRequest {
  libelle: string
  levelId: number
  genre?: string
}

export interface StudentDto {
  id: number
  firstName: string
  lastName: string
  dateOfBirth: string
  genre: string
}

export interface BulkTransferRequest {
  studentIds: number[]
  targetClassId: number
}

export interface AssignmentSummary {
  academicYear: string
  totalAssignments: number
  pendingAssignments: number
  lastAssignmentRun?: string
}

export interface FilterCriteria {
  categoryId?: number
  levelId?: number
  classId?: number
  year?: string
}
