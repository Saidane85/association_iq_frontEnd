import { FamilyStatus, Genre, TypeProf } from "./enums"

export interface Person {
    id: number
    nom: string
    prenom: string
    genre: Genre
    telephone?: string
    adresse?: string
    dateNaissance: string 
    active: boolean
  }
  export interface Condidat extends Person {
    cin?: string 
    adult: boolean
    parent?: Parent
    familyStatus?: FamilyStatus
    medicalConditions?: string
    additionalNotes?: string
    categoryAssociations: CondidatCategory[]
    classAssignments: CondidatClasse[]
  }
  export interface Parent extends Person {
    cin: string // Required for parents
    children: Condidat[]
  }
  
  export interface Prof extends Person {
    cin: string
    typeProf?: TypeProf
    certificat?: string
    educationLevel?: string
   
  }
  export interface Category {
    id: number
    libelle: string
    ageMin: number
    levels: Level[]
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
    nombreCandidats?: number
    genre?: Genre
    condidatClasses: CondidatClasse[]
  }
  
  export interface CondidatCategory {
    id: CondidatCategoryId
    condidat: Condidat
    category: Category
    academicYear: string
    status: "PENDING_ASSIGNMENT" | "ASSIGNED" | "GRADUATED"
    createdAt: string
  }
  
  export interface CondidatCategoryId {
    condidatId: number
    categoryId: number
  }
  
  export interface CondidatClasse {
    id: number
    condidat: Condidat
    classe: Classe
    year: string
  }
  

  // DTOs for API requests
  export interface AdminCandidateRegistrationRequest {
    nom: string
    prenom: string
    email: string
    telephone?: string
    adresse?: string
    dateNaissance: Date
    genre?: "MALE" | "FEMALE"
    cin?: string
    categoryIds: number[]
    adult: boolean
    additionalNotes?: string
    customPassword?: string
    nonTechSavvy?: boolean
  }
  
  export interface BulkTransferRequest {
    candidateIds: number[]
    targetClassId: number
    withinLevel: boolean
  }
  

  export interface AssignmentStatistics {
    totalAssignments: number
    pendingAssignments: number
    assignedStudents: number
    academicYear: string
  }
  
  export interface AssignmentState {
    totalAssignments: number
    pendingAssignments: number
    lastAssignmentRun?: string
    academicYear: string
  }
  
  export interface ClassCapacityInfo {
    classId: number
    className: string
    currentStudents: number
    maxCapacity?: number
    availableSpots: number
    isFull: boolean
  }
    