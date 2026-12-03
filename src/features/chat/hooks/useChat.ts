import { useCallback, useEffect, useRef, useState } from "react";
import { listChatMessages, sendChatMessage } from "@/api/chat";
import type { ChatMessage } from "@/api/chat/model";
import { ChatLoadState, ChatSendResult } from "@/features/chat/data";

export const useChat = (onRecordsChanged: () => Promise<void>) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadState, setLoadState] = useState<ChatLoadState>(ChatLoadState.Loading);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [latestAssistantId, setLatestAssistantId] = useState<number>();
  const sendingRef = useRef(false);
  const tempIdRef = useRef(0);

  const fetchMessages = useCallback(async () => {
    try {
      setMessages(await listChatMessages());
      setLatestAssistantId(undefined);
      setLoadState(ChatLoadState.Ready);
    } catch {
      setLoadState(ChatLoadState.Error);
    }
  }, []);

  useEffect(() => {
    // 规避 oxlint react/set-state-in-effect 对跨函数 async 调用的误报
    (async () => {
      await fetchMessages();
    })();
  }, [fetchMessages]);

  const reloadMessages = async () => {
    setLoadState(ChatLoadState.Loading);
    await fetchMessages();
  };

  const clearSendError = () => setSendFailed(false);

  const sendMessage = async (content: string, image?: string): Promise<ChatSendResult> => {
    if (sendingRef.current) return ChatSendResult.Busy;

    sendingRef.current = true;
    tempIdRef.current -= 1;
    const tempId = tempIdRef.current;
    const clientKey = `local-${-tempId}`;
    const optimisticMessage: ChatMessage = {
      id: tempId,
      role: "user",
      content: content.trim() === "" ? "[图片]" : content,
      actions: [],
      createdAt: Date.now(),
      imagePreview: image,
      clientKey,
    };

    setSending(true);
    setSendFailed(false);
    setMessages((previous) => [...previous, optimisticMessage]);

    try {
      const exchange = await sendChatMessage(content, image);
      const savedUserMessage: ChatMessage = {
        ...exchange.userMessage,
        imagePreview: image,
        clientKey,
      };
      setLatestAssistantId(exchange.assistantMessage.id);
      setMessages((previous) => [
        ...previous.filter((item) => item.id !== tempId),
        savedUserMessage,
        exchange.assistantMessage,
      ]);
      setLoadState(ChatLoadState.Ready);

      if (exchange.assistantMessage.actions.length > 0) {
        onRecordsChanged().catch(() => {});
      }

      return ChatSendResult.Sent;
    } catch {
      setMessages((previous) => previous.filter((item) => item.id !== tempId));
      setSendFailed(true);
      return ChatSendResult.Failed;
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  return {
    messages,
    loadState,
    sending,
    sendFailed,
    latestAssistantId,
    clearSendError,
    reloadMessages,
    sendMessage,
  };
};
