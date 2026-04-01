import { Genre } from './enums';

export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  token: string
  refreshToken: string
  expiresIn?: number
  role?: string
  username?: string
  customId?: string
  fullName?: string
  email?: string
  resetToken?: string
  resetUrl?: string
  id?: number
  user?: {
    id: number
    username: string
    email: string
    role: string
    verified: boolean
    passwordResetRequired?: boolean
    resetToken?: string
    resetUrl?: string
  }
}

export interface UserProfile {
  adult: boolean;
  status: null;
  dateNaissance: null;
  telephone: string | null;
  id: number
  username: string
  email: string
  role: string
  verified: boolean
  nom?: string
  prenom?: string
  userType?: string
  customId?: string
  createdAt?: string
  updatedAt?: string
  passwordResetRequired?: boolean
  resetToken?: string
  resetUrl?: string
}

export interface RegistrationRequest {
  nom: string
  prenom: string
  email: string
  username: string
  password: string
  telephone?: string
  adresse?: string
  dateNaissance: Date
  genre?: Genre
  cin?: string
  categoryIds: number[]
  adult: boolean
  additionalNotes?: string
}

export interface ChildRegistrationRequest {
  nom: string
  prenom: string
  dateNaissance: Date
  categoryIds: number[]
  familyStatus: string
  medicalConditions: string
  additionalNotes?: string
}

export interface RegistrationResponse {
  message: string
  userId: number
  username: string
  email: string
  verified: boolean
}
