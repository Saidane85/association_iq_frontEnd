// user.dto.ts
export interface UserDTO {
  id: number;
  customId: string;
  username: string;
  email: string;
  role: string;
  nom: string;
  prenom: string;
  telephone: string;
  adresse: string;
  dateNaissance: string;
  cin: string;
  // Add other fields from your backend
}

export interface ProfileUpdateRequest {
  email?: string;
  username?: string;
  prenom?: string;
  nom?: string;
  telephone?: string;
  adresse?: string;
  dateNaissance?: string;
  cin?: string;
  position?: string; // For agents
  medicalConditions?: string; // For candidates
  additionalNotes?: string; // For candidates
}

export interface PasswordChangeRequest {
  currentPassword: string;
  newPassword: string;
}