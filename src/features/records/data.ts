export enum RecordKind {
  Weight = 1, // 体重
  Training = 2, // 训练
  Nutrition = 3, // 饮食
}

export enum MealKind {
  Breakfast = 1, // 早餐
  Lunch = 2, // 午餐
  Dinner = 3, // 晚餐
  Snack = 4, // 加餐
}

export enum RecordLoadState {
  Loading = 1, // 加载中
  Ready = 2, // 加载成功
  Error = 3, // 加载失败
}

export const recordLabels: Record<RecordKind, string> = {
  [RecordKind.Weight]: "体重",
  [RecordKind.Training]: "训练",
  [RecordKind.Nutrition]: "饮食",
};

export const mealLabels: Record<MealKind, string> = {
  [MealKind.Breakfast]: "早餐",
  [MealKind.Lunch]: "午餐",
  [MealKind.Dinner]: "晚餐",
  [MealKind.Snack]: "加餐",
};

export const recordStatusMessages: Record<RecordLoadState, string> = {
  [RecordLoadState.Loading]: "正在加载记录…",
  [RecordLoadState.Ready]: "还没有记录",
  [RecordLoadState.Error]: "无法加载记录",
};
