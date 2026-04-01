import type { Role, Genre, FamilyStatus, TypeProf, UserStatus } from "./enums";
import type { AssignmentStatus } from "./enums";

export interface UserDTO {
 active: boolean;
  parentName: string;
  id: number;
  customId?: string;
  username: string;
  email: string;
  role: Role;
  enabled: boolean;
  status?: UserStatus;
  nom?: string;
  prenom?: string;
  telephone?: string;
  adresse?: string;
  dateNaissance?: Date;
  genre?: Genre;
  cin?: string;
  position?: string;
  typeProf?: TypeProf;
  adult?: boolean;
  familyStatus?: FamilyStatus;
  medicalConditions?: string;
  additionalNotes?: string;
  categoryId?: number;
  categoryEnrollments?: { categoryId: number; categoryName: string; academicYear: string; status: AssignmentStatus }[];
  activeAcademicYears?: string[];
  lastLoginDate?: Date;
  loginCount?: number;
}


export interface ProfileUpdateRequest {
  telephone?: string;
  adresse?: string;
  email?: string;
  medicalConditions?: string;
  additionalNotes?: string;
}

export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}