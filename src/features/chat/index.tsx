import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import { ChatLoadState, chatPromptSuggestions, chatStatusMessages } from "./data";
import { useChat } from "./hooks/useChat";
import type { ChatPanelProps } from "./model";
import { compressImage } from "./utils/compressImage";
import styles from "./ChatPanel.module.scss";

export const ChatPanel = ({ onRecordsChanged }: ChatPanelProps) => {
  const { messages, loadState, sending, sendFailed, reloadMessages, sendMessage } = useChat(onRecordsChanged);
  const [draft, setDraft] = useState("");
  const [attachedImage, setAttachedImage] = useState<string>();
  const [imageError, setImageError] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const container = listRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages.length, sending]);

  const loading = loadState === ChatLoadState.Loading;
  const canSend = !sending && !loading && (draft.trim() !== "" || Boolean(attachedImage));

  const submitDraft = async () => {
    if (!canSend) return;

    const text = draft;
    const image = attachedImage;
    setDraft("");
    setAttachedImage(undefined);
    setImageError(false);

    const sent = await sendMessage(text, image);
    if (!sent) {
      setDraft((current) => current || text);
      if (image) setAttachedImage((current) => current || image);
    }
  };

  const pickSuggestion = (prompt: string) => {
    setDraft(prompt);
    inputRef.current?.focus();
  };

  const handleImageSelect = async (file: File | undefined) => {
    if (!file) return;

    setImageError(false);
    try {
      setAttachedImage(await compressImage(file));
    } catch {
      setImageError(true);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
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

        {messages.map((message) => {
          const isUser = message.role === "user";
          if (isUser) {
            return (
              <div key={message.id} className={`${styles.messageRow} ${styles.userRow}`}>
                <div className={styles.userBubble}>
                  {message.imagePreview && (
                    <img className={styles.messageImage} src={message.imagePreview} alt="上传的图片" />
                  )}
                  {message.content !== "[图片]" && <p>{message.content}</p>}
                  {message.content === "[图片]" && !message.imagePreview && <p>[图片]</p>}
                </div>
              </div>
            );
          }

          return (
            <div key={message.id} className={`${styles.messageRow} ${styles.assistantRow}`}>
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
              </div>
              <div className={styles.assistantBody}>
                <Markdown>{message.content}</Markdown>
              </div>
            </div>
          );
        })}

        {sending && (
          <div className={`${styles.messageRow} ${styles.assistantRow}`}>
            <div className={styles.assistantHeader}>
              <img className={styles.assistantAvatar} src="/forma-192.png" alt="" width={22} height={22} />
              <span className={styles.thinking}>正在处理…</span>
            </div>
          </div>
        )}
      </div>

      <form
        className={styles.composer}
        onSubmit={(event) => {
          event.preventDefault();
          submitDraft();
        }}
      >
        {(sendFailed || imageError) && (
          <p className={styles.sendError} role="alert">
            {imageError ? "图片读取失败，请换一张重试。" : "发送失败，请检查网络或稍后重试。"}
          </p>
        )}
        <div className={styles.inputShell}>
          {attachedImage && (
            <div className={styles.previewStrip}>
              <div className={styles.previewItem}>
                <img src={attachedImage} alt="待发送图片" />
                <button
                  className={styles.removePreview}
                  type="button"
                  aria-label="移除图片"
                  onClick={() => setAttachedImage(undefined)}
                >
                  ×
                </button>
              </div>
            </div>
          )}

          <div className={styles.inputRow}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(event) => handleImageSelect(event.target.files?.[0])}
            />
            <button
              className={styles.attachButton}
              type="button"
              aria-label="上传图片"
              disabled={sending || loading}
              onClick={() => fileInputRef.current?.click()}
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
              placeholder="问 Forma，或发体重/餐食图…"
              disabled={sending || loading}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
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
