import { Genre } from "./enums"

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

export interface RegistrationResponseDTO {
  message: string
  userId: number
  username: string
  email: string
  verified: boolean
}


export interface CredentialsResponseDTO {
  message: string
  username: string
  password: string
  fullName: string
  printableHtml?: string // Changed from credentialsHtml to match backend
}


export interface LoginRequest {
  username: string
  password: string
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  user: {
    id: number
    username: string
    email: string
    roles: string[]
  }
}

export interface RefreshTokenRequest {
  refreshToken: string
}

export interface RefreshTokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
}
