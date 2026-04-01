// Example DTOs that would be compatible with our frontend code

// Registration Request DTOs
export interface CandidateRegistrationRequestDTO {
    nom: string
    prenom: string
    email: string
    username: string
    password: string
    telephone?: string
    adresse?: string
    dateNaissance: string // ISO date string format
    genre?: string
    cin?: string
    categoryIds: number[]
    additionalNotes?: string
    adult?: boolean
  }
  
  export interface AdminCandidateRegistrationRequestDTO {
    nom: string
    prenom: string
    email: string
    telephone?: string
    adresse?: string
    dateNaissance: string // ISO date string format
    genre?: string
    cin?: string
    categoryIds: number[]
    additionalNotes?: string
    nonTechSavvy: boolean
    customPassword?: string
  }
  
  // Registration Response DTOs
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
    // We don't need credentialsHtml from backend since we generate it in frontend
  }
  
  // Category DTOs
  export interface CategoryDTO {
    id: number
    libelle: string
    description?: string
    ageMin?: number
    ageMax?: number
    isActive: boolean
    createdAt: string // ISO date string format
    updatedAt: string // ISO date string format
  }
  
  export interface CategoryEnrollmentRequestDTO {
    userId: number
    userType: string // 'CANDIDATE', 'CHILD', etc.
    categoryIds: number[]
  }
  