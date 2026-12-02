export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: number;
  role: ChatRole;
  content: string;
  actions: string[];
  createdAt: number;
};

export type ChatExchange = {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
};
