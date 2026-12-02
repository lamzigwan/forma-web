import type { MealKind, RecordKind } from "@/features/records/data";

export type RecordDraft =
  | {
      kind: RecordKind.Training;
      exercise: string;
      setCount: number;
      repetitionsPerSet: number;
      loadKilograms?: number;
    }
  | {
      kind: RecordKind.Weight;
      kilograms: number;
    }
  | {
      kind: RecordKind.Nutrition;
      meal: MealKind;
      description: string;
    };

export type DailyRecord = RecordDraft & {
  id: number;
  recordDate: string;
  recordedAt: number;
};
