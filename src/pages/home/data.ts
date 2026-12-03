export const recordUtcOffsetHours = 8;

export const recentRecordLimit = 10;

export enum WeightChartRange {
  SevenDays = 7, // 近 7 天
  ThirtyDays = 30, // 近 30 天
}

export const weightChartRanges = [
  { value: WeightChartRange.SevenDays, label: "7天" },
  { value: WeightChartRange.ThirtyDays, label: "30天" },
] as const;
