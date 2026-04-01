export enum SalleType {
  SALLE = 'SALLE',
  MOSQUEE = 'MOSQUEE'
}

export interface Room {
  id?: number;
  libelle: string;
  capacite?: number;
  type: SalleType;
  mosqueeName?: string;
  sessionCount?: number;
  utilizationPercentage?: number;
  utilizationLevel?: 'LOW' | 'MEDIUM' | 'HIGH';
} 