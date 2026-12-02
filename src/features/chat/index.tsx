import { useEffect, useRef, useState } from "react";
import { ChatLoadState, chatPromptSuggestions, chatStatusMessages } from "./data";
import { useChat } from "./hooks/useChat";
import type { ChatPanelProps } from "./model";
import styles from "./ChatPanel.module.scss";

export const ChatPanel = ({ onRecordsChanged }: ChatPanelProps) => {
  const { messages, loadState, sending, sendFailed, reloadMessages, sendMessage } = useChat(onRecordsChanged);
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const container = listRef.current;
    if (container) container.scrollTop = container.scrollHeight;
  }, [messages.length, sending]);

  const loading = loadState === ChatLoadState.Loading;

  const submitDraft = async () => {
    if (draft.trim() === "" || sending || loading) return;

    const text = draft;
    setDraft("");

    const sent = await sendMessage(text);
    if (!sent) setDraft((current) => current || text);
  };

  const pickSuggestion = (prompt: string) => {
    setDraft(prompt);
    inputRef.current?.focus();
  };

  return (
    <section className={styles.panel} aria-label="AI 健身助手">
      <div className={styles.messages} ref={listRef}>
        {messages.length === 0 && (
          <div className={styles.empty}>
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
          return (
            <div
              key={message.id}
              className={`${styles.bubbleRow} ${isUser ? styles.userRow : styles.assistantRow}`}
            >
              {!isUser && message.actions.length > 0 && (
                <div className={styles.actions}>
                  {message.actions.map((action, index) => (
                    <span key={`${message.id}-${index}`} className={styles.actionTag}>
                      ✓ {action}
                    </span>
                  ))}
                </div>
              )}
              <div className={`${styles.bubble} ${isUser ? styles.userBubble : styles.assistantBubble}`}>
                {message.content}
              </div>
            </div>
          );
        })}

        {sending && (
          <div className={`${styles.bubbleRow} ${styles.assistantRow}`}>
            <div className={`${styles.bubble} ${styles.assistantBubble} ${styles.thinking}`}>
              正在处理…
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
        {sendFailed && (
          <p className={styles.sendError} role="alert">
            发送失败，请检查网络或稍后重试。
          </p>
        )}
        <div className={styles.inputShell}>
          <textarea
            ref={inputRef}
            rows={1}
            value={draft}
            placeholder="说说体重、练了什么或吃了什么…"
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
            disabled={sending || loading || draft.trim() === ""}
          >
            发送
          </button>
        </div>
      </form>
    </section>
  );
};
