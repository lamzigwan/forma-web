export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: number; // 主键 ID
  role: ChatRole; // 消息角色
  content: string; // 消息内容
  actions: string[]; // 执行动作摘要
  createdAt: number; // 创建时间戳
  imagePreviews?: string[]; // 本地图片预览列表
  clientKey?: string; // 前端渲染稳定键
};

export type ChatExchange = {
  userMessage: ChatMessage; // 用户消息
  assistantMessage: ChatMessage; // AI 回复
};

export type ChatStreamHandlers = {
  onAction?: (action: string) => void; // 工具执行回调
  onDelta?: (text: string) => void; // 流式文本增量回调
  onReset?: () => void; // 工具轮重置文本回调
};
