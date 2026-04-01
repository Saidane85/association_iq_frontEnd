export interface Category {
  id: number
  libelle: string
  ageMin: number
  levels?: Level[]
  active: boolean
}

export interface Level {
  id: number
  name: string
  description?: string
  category?: Category
}

export interface CategoryEnrollmentRequest {
  userId: number
  userType: string // 'CANDIDATE', 'CHILD', etc.
  categoryIds: number[]
}
