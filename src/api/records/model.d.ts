import type { MealKind, RecordKind } from "@/features/records/data";

export type RecordDraft =
  | {
      kind: RecordKind.Training; // 记录类型
      exercise: string; // 训练动作
      setCount: number; // 组数
      repetitionsPerSet: number; // 每组次数
      loadKilograms?: number; // 负重
    }
  | {
      kind: RecordKind.Weight; // 记录类型
      kilograms: number; // 体重
    }
  | {
      kind: RecordKind.Nutrition; // 记录类型
      meal: MealKind; // 餐次
      description: string; // 饮食内容
    };

export type DailyRecord = RecordDraft & {
  id: number; // 主键 ID
  recordDate: string; // 记录日期
  recordedAt: number; // 记录时间戳
};
