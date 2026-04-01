import type { FamilyStatus, Genre, MedicalCondition, TypeProf } from "./enums"

// Updated to match backend DTOs
export interface AdminCandidateRegistrationRequest {
  nom: string // Changed from firstName
  prenom: string // Changed from lastName
  email: string
  telephone?: string // Changed from phoneNumber
  adresse?: string // Changed from address
  dateNaissance: Date // Changed from birthDate
  genre?: Genre // Changed from gender
  cin?: string
  categoryIds: number[]
  adult: boolean
  additionalNotes?: string
  customPassword?: string
  nonTechSavvy: boolean
}

export interface AdminParentRegistrationRequest {
  nom: string
  prenom: string
  email: string
  telephone?: string
  adresse?: string
  dateNaissance: Date
  genre: Genre
  cin: string
  customPassword?: string
  nonTechSavvy: boolean
}

export interface AdminChildRegistrationRequest {
  nom: string
  prenom: string
  dateNaissance: Date
  genre?: Genre // Optional since it might not be in your backend DTO
  familyStatus?: FamilyStatus
  medicalConditions?: MedicalCondition | string
  additionalNotes?: string
  categoryIds: number[]
  customPassword?: string
}

export interface AdminFamilyRegistrationRequest {
  parentInfo: AdminParentRegistrationRequest
  childrenInfo: AdminChildRegistrationRequest[]
}

export interface TeacherRegistrationRequest {
  nom: string
  prenom: string
  email: string
  telephone?: string
  adresse?: string
  dateNaissance: Date
  genre: Genre
  cin: string
  typeProf: TypeProf
  specialization?: string
  experience?: string
  customPassword?: string
  additionalNotes?: string
  certificat?: string; 
}

export interface AgentRegistrationRequest {
  nom: string
  prenom: string
  email: string
  telephone?: string
  adresse?: string
  dateNaissance: Date
  genre: Genre
  cin: string
  additionalNotes?: string
}
