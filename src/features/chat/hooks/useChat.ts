import { useCallback, useEffect, useRef, useState } from "react";
import { listChatMessages, streamChatMessage } from "@/api/chat";
import type { ChatMessage } from "@/api/chat/model";
import { ChatLoadState, ChatSendResult } from "@/features/chat/data";

export const useChat = (onRecordsChanged: () => Promise<void>) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadState, setLoadState] = useState<ChatLoadState>(ChatLoadState.Loading);
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [streamingKey, setStreamingKey] = useState<string>();
  const sendingRef = useRef(false);
  const tempIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchMessages = useCallback(async () => {
    try {
      setMessages(await listChatMessages());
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

  useEffect(() => () => {
    abortControllerRef.current?.abort();
  }, []);

  const reloadMessages = async () => {
    setLoadState(ChatLoadState.Loading);
    await fetchMessages();
  };

  const clearSendError = () => setSendFailed(false);

  const sendMessage = async (content: string, images: string[]): Promise<ChatSendResult> => {
    if (sendingRef.current) return ChatSendResult.Busy;

    sendingRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    tempIdRef.current -= 1;
    const userTempId = tempIdRef.current;
    const userClientKey = `local-u-${-userTempId}`;
    tempIdRef.current -= 1;
    const assistantTempId = tempIdRef.current;
    const assistantClientKey = `local-a-${-assistantTempId}`;

    const imagePreviews = images.length > 0 ? images : undefined;
    const imageTag = images.length > 1 ? `[${images.length}张图片]` : "[图片]";
    const optimisticUser: ChatMessage = {
      id: userTempId,
      role: "user",
      content: content.trim() === "" ? imageTag : content,
      actions: [],
      createdAt: Date.now(),
      imagePreviews,
      clientKey: userClientKey,
    };
    const streamingAssistant: ChatMessage = {
      id: assistantTempId,
      role: "assistant",
      content: "",
      actions: [],
      createdAt: Date.now(),
      clientKey: assistantClientKey,
    };

    let receivedAction = false;
    setSending(true);
    setSendFailed(false);
    setStreamingKey(assistantClientKey);
    setMessages((previous) => [...previous, optimisticUser, streamingAssistant]);

    try {
      const exchange = await streamChatMessage(
        content,
        images,
        {
          onAction: (action) => {
            receivedAction = true;
            setMessages((previous) =>
              previous.map((item) =>
                item.clientKey === assistantClientKey ? { ...item, actions: [...item.actions, action] } : item,
              ),
            );
          },
          onDelta: (text) => {
            setMessages((previous) =>
              previous.map((item) =>
                item.clientKey === assistantClientKey ? { ...item, content: item.content + text } : item,
              ),
            );
          },
          onReset: () => {
            setMessages((previous) =>
              previous.map((item) => (item.clientKey === assistantClientKey ? { ...item, content: "" } : item)),
            );
          },
        },
        controller.signal,
      );

      if (controller.signal.aborted) return ChatSendResult.Busy;

      const savedUserMessage: ChatMessage = {
        ...exchange.userMessage,
        imagePreviews,
        clientKey: userClientKey,
      };
      const savedAssistantMessage: ChatMessage = {
        ...exchange.assistantMessage,
        clientKey: assistantClientKey,
      };

      setMessages((previous) =>
        previous.map((item) => {
          if (item.clientKey === userClientKey) return savedUserMessage;
          if (item.clientKey === assistantClientKey) return savedAssistantMessage;
          return item;
        }),
      );
      setLoadState(ChatLoadState.Ready);

      if (exchange.assistantMessage.actions.length > 0) {
        onRecordsChanged().catch(() => {});
      }

      return ChatSendResult.Sent;
    } catch {
      if (controller.signal.aborted) return ChatSendResult.Busy;

      setMessages((previous) =>
        previous.filter((item) => item.clientKey !== userClientKey && item.clientKey !== assistantClientKey),
      );
      setSendFailed(true);
      if (receivedAction) {
        onRecordsChanged().catch(() => {});
      }
      return ChatSendResult.Failed;
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      sendingRef.current = false;
      if (!controller.signal.aborted) {
        setSending(false);
        setStreamingKey(undefined);
      }
    }
  };

  return {
    messages,
    loadState,
    sending,
    sendFailed,
    streamingKey,
    clearSendError,
    reloadMessages,
    sendMessage,
  };
};
