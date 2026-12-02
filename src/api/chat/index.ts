import { http } from "@/utils/http";
import type { ChatExchange, ChatMessage } from "./model";

export const listChatMessages = () => http.get<ChatMessage[]>("/api/chat/messages");

export const sendChatMessage = (content: string) => http.post<ChatExchange>("/api/chat", { content });
