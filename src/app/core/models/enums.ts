export enum Role {
  ADMIN = "ADMIN",
  ENSEIGNANT = "ENSEIGNANT",
  PARENT = "PARENT",
  CANDIDATE = "CANDIDATE",
  CHILD = "CHILD",
  AGENT = "AGENT",
}

export enum Genre {
  HOMME = "HOMME",
  FEMME = "FEMME",
}

// In your enums.ts file
export enum FamilyStatus {
  NORMAL = 'NORMAL',
  ORPHAN = 'ORPHAN',
  SINGLE_PARENT = 'SINGLE_PARENT',
  LARGE_FAMILY = 'LARGE_FAMILY',
  OTHER = 'OTHER',
DIVORCED_PARENTS="DIVORCED_PARENTS"
  // Add any other values that exist in your backend
}
export enum TypeProf {
  PRINCIPAL = "PRINCIPAL",
  REMPLACANT = "REMPLACANT",
}

// Added medical condition enum with ADHD and other conditions
export enum MedicalCondition {
  NONE = "NONE",
  CHRONIC = "CHRONIC",
  DISABILITY = "DISABILITY",
  ALLERGY = "ALLERGY",
  ADHD = "ADHD",
  AUTISM = "AUTISM",
  DYSLEXIA = "DYSLEXIA",
  OTHER = "OTHER",
}
export enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED",
  PENDING = "PENDING",
}
export enum AssignmentStatus {
 PENDING_ASSIGNMENT= "PENDING_ASSIGNMENT",
    ASSIGNED = "ASSIGNED",
  GRADUATED = "GRADUATED",
}
