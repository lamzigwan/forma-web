import type { MealKind, RecordKind } from "@/features/records/data";

export type RecordDraft =
  | { kind: RecordKind.Training; exercise: string; sets: number; reps: number; load?: number }
  | { kind: RecordKind.Weight; kilograms: number }
  | { kind: RecordKind.Nutrition; meal: MealKind; description: string };

export type DailyRecord = RecordDraft & {
  id: number;
  recordDate: string;
  recordedAt: number;
};
