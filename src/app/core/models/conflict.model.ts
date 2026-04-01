// src/app/models/conflict.model.ts
export interface ConflictDTO {
  details: any;
  id: number;
  conflictType: string;
  message: string;
  messageAr?: string;
  severity: number;
  affectedSessionIds: number[];
}

export interface ConflictCheckResult {
  hasConflicts: boolean;
  conflicts: ConflictDTO[];
}