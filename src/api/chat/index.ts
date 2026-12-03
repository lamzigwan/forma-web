import { http } from "@/utils/http";
import type { ChatExchange, ChatMessage, ChatStreamHandlers } from "./model";

export const listChatMessages = () => http.get<ChatMessage[]>("/api/chat/messages");

export const streamChatMessage = async (
  content: string,
  images: string[],
  handlers: ChatStreamHandlers,
  signal?: AbortSignal,
): Promise<ChatExchange> => {
  const response = await http.postStream(
    "/api/chat/stream",
    images.length > 0 ? { content, images } : { content },
    { signal },
  );

  if (!response.body) throw new Error("Empty response stream");

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let exchange: ChatExchange | undefined;
  let completed = false;

  const processFrame = (frame: string) => {
    let eventName = "message";
    const dataLines: string[] = [];

    for (const rawLine of frame.split(/\r?\n/)) {
      if (rawLine.startsWith("event:")) {
        eventName = rawLine.slice(6).trim();
      } else if (rawLine.startsWith("data:")) {
        dataLines.push(rawLine.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) return;

    const payload = JSON.parse(dataLines.join("\n")) as Record<string, unknown>;
    if (eventName === "action" && typeof payload.action === "string") {
      handlers.onAction?.(payload.action);
      return;
    }
    if (eventName === "delta" && typeof payload.text === "string") {
      handlers.onDelta?.(payload.text);
      return;
    }
    if (eventName === "reset") {
      handlers.onReset?.();
      return;
    }
    if (eventName === "done") {
      exchange = payload as unknown as ChatExchange;
      return;
    }
    if (eventName === "error") {
      throw new Error(typeof payload.message === "string" ? payload.message : "Stream error");
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) {
        if (frame.trim()) processFrame(frame);
      }
    }

    buffer += decoder.decode();
    if (buffer.trim()) processFrame(buffer);
    completed = true;
  } finally {
    if (!completed) {
      await reader.cancel().catch(() => {});
    }
    reader.releaseLock();
  }

  if (!exchange) throw new Error("Stream ended without completion");
  return exchange;
};
