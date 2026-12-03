import { memo, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import type { ChatMessage } from "@/api/chat/model";
import { ChatLoadState, ChatSendResult, chatPromptSuggestions, chatStatusMessages, maxChatImages } from "./data";
import { useChat } from "./hooks/useChat";
import type { ChatPanelProps } from "./model";
import { compressImage } from "./utils/compressImage";
import styles from "./ChatPanel.module.scss";

type AttachedImage = {
  id: number;
  dataUrl: string;
};

const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

const ChatMessageItem = memo(
  ({ message, animate, streaming }: { message: ChatMessage; animate: boolean; streaming: boolean }) => {
    const [entered, setEntered] = useState(!animate);

    if (message.role === "user") {
      const previews = message.imagePreviews ?? [];
      const displayText =
        previews.length > 0 ? message.content.replace(/(?:^|\n)\[(?:\d+张)?图片\]$/, "") : message.content;

      return (
        <div
          className={`${styles.messageRow} ${styles.userRow} ${!entered ? styles.userEnter : ""}`}
          onAnimationEnd={() => setEntered(true)}
        >
          <div className={styles.userBubble}>
            {previews.length === 1 && (
              <img className={styles.messageImage} src={previews[0]} alt="上传的图片" />
            )}
            {previews.length > 1 && (
              <div className={styles.messageImageGrid}>
                {previews.map((src, index) => (
                  <img
                    key={`${message.clientKey ?? message.id}-img-${index}`}
                    className={styles.messageGridImage}
                    src={src}
                    alt="上传的图片"
                  />
                ))}
              </div>
            )}
            {displayText && <p>{displayText}</p>}
          </div>
        </div>
      );
    }

    return (
      <div
        className={`${styles.messageRow} ${styles.assistantRow} ${!entered ? styles.assistantEnter : ""}`}
        onAnimationEnd={() => setEntered(true)}
      >
        <div className={styles.assistantHeader}>
          <img className={styles.assistantAvatar} src="/forma-192.png" alt="" width={22} height={22} />
          {message.actions.length > 0 && (
            <div className={styles.actions}>
              {message.actions.map((action, index) => (
                <span key={`${message.id}-${index}`} className={styles.actionTag}>
                  ✓ {action}
                </span>
              ))}
            </div>
          )}
          {streaming && message.content === "" && <span className={styles.thinking}>正在处理…</span>}
        </div>
        {message.content !== "" && (
          <div className={styles.assistantBody}>
            <Markdown components={markdownComponents}>{message.content}</Markdown>
          </div>
        )}
      </div>
    );
  },
);

export const ChatPanel = ({ active, onRecordsChanged }: ChatPanelProps) => {
  const {
    messages,
    loadState,
    sending,
    sendFailed,
    streamingKey,
    clearSendError,
    reloadMessages,
    sendMessage,
  } = useChat(onRecordsChanged);
  const [draft, setDraft] = useState("");
  const [attachedImages, setAttachedImages] = useState<AttachedImage[]>([]);
  const [compressingCount, setCompressingCount] = useState(0);
  const [imageNotice, setImageNotice] = useState("");
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const libraryInputRef = useRef<HTMLInputElement>(null);
  const attachButtonRef = useRef<HTMLButtonElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const previewIdRef = useRef(0);
  const pendingImageCountRef = useRef(0);
  const initializedScrollRef = useRef(false);
  const lastScrollStateRef = useRef({ count: 0, tailLength: 0 });

  const lastMessageContentLength = messages.at(-1)?.content.length ?? 0;

  useEffect(() => {
    const container = listRef.current;
    if (!active || !container || container.clientHeight === 0 || messages.length === 0) return;

    if (!initializedScrollRef.current) {
      initializedScrollRef.current = true;
      lastScrollStateRef.current = { count: messages.length, tailLength: lastMessageContentLength };
      container.scrollTop = container.scrollHeight;
      return;
    }

    const countChanged = messages.length !== lastScrollStateRef.current.count;
    const streamGrew = lastMessageContentLength !== lastScrollStateRef.current.tailLength;
    if (!countChanged && !streamGrew) return;

    lastScrollStateRef.current = { count: messages.length, tailLength: lastMessageContentLength };

    const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
    if (!countChanged && distanceFromBottom > 120) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frameId = requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: countChanged && !reducedMotion ? "smooth" : "auto",
      });
    });
    return () => cancelAnimationFrame(frameId);
  }, [active, messages.length, lastMessageContentLength]);

  useEffect(() => {
    if (!attachMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (attachMenuRef.current?.contains(target) || attachButtonRef.current?.contains(target)) return;
      setAttachMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setAttachMenuOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [attachMenuOpen]);

  const loading = loadState === ChatLoadState.Loading;
  const compressing = compressingCount > 0;
  const attachDisabled = sending || loading || compressing || attachedImages.length >= maxChatImages;
  const showAttachMenu = attachMenuOpen && !attachDisabled;
  const canSend = !sending && !loading && !compressing && (draft.trim() !== "" || attachedImages.length > 0);

  const submitDraft = async () => {
    if (!canSend) return;

    const text = draft;
    const images = attachedImages;
    setAttachMenuOpen(false);
    setDraft("");
    setAttachedImages([]);
    setImageNotice("");

    const result = await sendMessage(
      text,
      images.map((item) => item.dataUrl),
    );
    if (result === ChatSendResult.Failed) {
      setDraft((current) => current || text);
      if (images.length > 0) setAttachedImages((current) => (current.length > 0 ? current : images));
    }
  };

  const pickSuggestion = (prompt: string) => {
    setAttachMenuOpen(false);
    setDraft(prompt);
    setImageNotice("");
    clearSendError();
    inputRef.current?.focus();
  };

  const handleImagesSelect = async (rawFiles: FileList | File[] | null) => {
    const files = rawFiles ? Array.from(rawFiles) : [];
    if (files.length === 0) return;

    const remaining = maxChatImages - attachedImages.length - pendingImageCountRef.current;
    if (remaining <= 0) {
      setImageNotice(`最多一次发送 ${maxChatImages} 张图片。`);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (libraryInputRef.current) libraryInputRef.current.value = "";
      return;
    }

    const selected = files.slice(0, remaining);
    const exceeded = files.length > remaining;
    const hadPending = pendingImageCountRef.current > 0;
    pendingImageCountRef.current += selected.length;

    setCompressingCount((count) => count + 1);
    if (exceeded) {
      setImageNotice(`最多一次发送 ${maxChatImages} 张图片。`);
    } else if (!hadPending) {
      setImageNotice("");
    }
    clearSendError();

    const compressed: AttachedImage[] = [];
    let hasFailure = false;

    try {
      for (const file of selected) {
        try {
          const dataUrl = await compressImage(file);
          previewIdRef.current += 1;
          compressed.push({ id: previewIdRef.current, dataUrl });
        } catch {
          hasFailure = true;
        }
      }

      if (compressed.length > 0) {
        setAttachedImages((previous) => [...previous, ...compressed].slice(0, maxChatImages));
      }
      if (hasFailure) {
        setImageNotice("部分或全部图片读取失败，请换一张重试。");
      }
    } finally {
      pendingImageCountRef.current = Math.max(0, pendingImageCountRef.current - selected.length);
      setCompressingCount((count) => count - 1);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (libraryInputRef.current) libraryInputRef.current.value = "";
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (sending || loading) return;

    const imageFiles: File[] = [];
    for (const item of Array.from(event.clipboardData.items)) {
      if (item.kind !== "file") continue;
      const file = item.getAsFile();
      if (file && (item.type.startsWith("image/") || file.type.startsWith("image/"))) {
        imageFiles.push(file);
      }
    }
    if (imageFiles.length === 0) {
      for (const file of Array.from(event.clipboardData.files)) {
        if (file.type.startsWith("image/")) imageFiles.push(file);
      }
    }
    if (imageFiles.length === 0) return;

    const plainText = event.clipboardData.getData("text/plain").trim();
    const isFileNameOnly = plainText !== "" && imageFiles.some((file) => file.name === plainText);
    if (plainText === "" || isFileNameOnly) {
      event.preventDefault();
    }
    handleImagesSelect(imageFiles);
  };

  const openImagePicker = (input: HTMLInputElement | null) => {
    setAttachMenuOpen(false);
    input?.click();
  };

  return (
    <section className={styles.panel} aria-label="AI 健身助手">
      <div className={styles.messages} ref={listRef}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            {loadState === ChatLoadState.Ready && <h2 className={styles.greeting}>今天练什么？</h2>}
            <p className={styles.emptyText} role={loadState === ChatLoadState.Error ? "alert" : undefined}>
              {chatStatusMessages[loadState]}
            </p>
            {loadState === ChatLoadState.Error && (
              <button className={styles.retryButton} type="button" onClick={reloadMessages}>
                重试
              </button>
            )}
            {loadState === ChatLoadState.Ready && (
              <div className={styles.suggestions}>
                {chatPromptSuggestions.map((prompt) => (
                  <button
                    key={prompt}
                    className={styles.suggestionChip}
                    type="button"
                    onClick={() => pickSuggestion(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((message) => (
          <ChatMessageItem
            key={message.clientKey ?? message.id}
            message={message}
            animate={Boolean(message.clientKey)}
            streaming={message.clientKey !== undefined && message.clientKey === streamingKey}
          />
        ))}
      </div>

      <form
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          submitDraft();
        }}
      >
        {(sendFailed || imageNotice) && (
          <p className={styles.sendError} role="alert">
            {imageNotice || "发送失败，请检查网络或稍后重试。"}
          </p>
        )}
        <div className={styles.inputShell}>
          {showAttachMenu && (
            <div ref={attachMenuRef} className={styles.attachMenu} role="menu" aria-label="图片上传方式">
              <button
                className={styles.attachMenuItem}
                type="button"
                role="menuitem"
                onClick={() => openImagePicker(cameraInputRef.current)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2.1l1.2-1.6A1.5 1.5 0 0 1 11 3.8h2a1.5 1.5 0 0 1 1.2.6L15.4 6h2.1A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                  <circle cx="12" cy="12.5" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                </svg>
                <span>拍照</span>
              </button>
              <button
                className={styles.attachMenuItem}
                type="button"
                role="menuitem"
                onClick={() => openImagePicker(libraryInputRef.current)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <rect
                    x="3.5"
                    y="5"
                    width="17"
                    height="14"
                    rx="2.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <circle cx="9" cy="10" r="1.5" fill="currentColor" />
                  <path
                    d="m5 17 4.5-4.5a1.2 1.2 0 0 1 1.7 0l2.3 2.3 2-2a1.2 1.2 0 0 1 1.7 0L19 14.6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>相册或文件</span>
              </button>
            </div>
          )}

          {attachedImages.length > 0 && (
            <div className={styles.previewStrip}>
              {attachedImages.map((image) => (
                <div key={image.id} className={styles.previewItem}>
                  <img src={image.dataUrl} alt="待发送图片" />
                  <button
                    className={styles.removePreview}
                    type="button"
                    aria-label="移除图片"
                    onClick={() => {
                      setAttachedImages((previous) => previous.filter((item) => item.id !== image.id));
                      setImageNotice("");
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className={styles.inputRow}>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={(event) => handleImagesSelect(event.target.files)}
            />
            <input
              ref={libraryInputRef}
              type="file"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => handleImagesSelect(event.target.files)}
            />
            <button
              ref={attachButtonRef}
              className={`${styles.attachButton} ${showAttachMenu ? styles.attachButtonOpen : ""}`}
              type="button"
              aria-label="上传图片"
              aria-haspopup="menu"
              aria-expanded={showAttachMenu}
              disabled={attachDisabled}
              onClick={() => {
                inputRef.current?.blur();
                setAttachMenuOpen((open) => !open);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 5v14M5 12h14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              aria-label="输入消息"
              disabled={sending || loading}
              onPaste={handlePaste}
              onChange={(event) => {
                setDraft(event.target.value);
                if (sendFailed) clearSendError();
              }}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter"
                  && !event.shiftKey
                  && !event.nativeEvent.isComposing
                  && event.nativeEvent.keyCode !== 229
                ) {
                  event.preventDefault();
                  submitDraft();
                }
              }}
            />

            <button
              className={styles.sendButton}
              type="submit"
              aria-label="发送"
              disabled={!canSend}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 19V5m0 0-6 6m6-6 6 6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
};
