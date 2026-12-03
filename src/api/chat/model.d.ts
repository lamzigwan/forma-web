export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: number; // 主键 ID
  role: ChatRole; // 消息角色
  content: string; // 消息内容
  actions: string[]; // 执行动作摘要
  createdAt: number; // 创建时间戳
  imagePreview?: string; // 本地图片预览
};

export type ChatExchange = {
  userMessage: ChatMessage; // 用户消息
  assistantMessage: ChatMessage; // AI 回复
};
                                                   