export interface Category {
  id?: number;
  libelle: string;
  ageMin: number;
  active: boolean;
  levels?: Level[];
}

export interface Level {
  id?: number;
  libelle: string;
  category?: Category;
  categoryId?: number;
  ordre?: number;
  isTerminal?: boolean;
} 