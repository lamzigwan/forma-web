export enum ChatLoadState {
  Loading = 1, // 加载中
  Ready = 2, // 加载成功
  Error = 3, // 加载失败
}

export enum ChatSendResult {
  Sent = 1, // 发送成功
  Failed = 2, // 发送失败
  Busy = 3, // 发送中忽略
}

export const chatStatusMessages: Record<ChatLoadState, string> = {
  [ChatLoadState.Loading]: "正在加载对话…",
  [ChatLoadState.Ready]: "发句话就能记体重、训练和饮食",
  [ChatLoadState.Error]: "无法加载对话",
};

export const maxChatImages = 4;

export const chatPromptSuggestions = [
  "今早体重 71.2 kg",
  "刚练完卧推 4 组 8 次 80 kg",
  "午饭吃了鸡胸肉 200g 配米饭",
  "看看我最近的体重和训练情况",
];
