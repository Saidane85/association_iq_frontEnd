export interface ChildRegistrationRequest {
    nom: string
    prenom: string
    dateNaissance: Date
    categoryIds: number[]
    familyStatus?: string
    medicalConditions?: string
    additionalNotes?: string
    customPassword?: string
  }
  
  export interface CredentialsResponseDTO {
    message: string
    username: string
    password: string
    fullName: string
    credentialsHtml: string
  }
  