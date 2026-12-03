import { useState } from "react";
import type { LoginScreenProps } from "./model";
import styles from "./LoginScreen.module.scss";

export const LoginScreen = ({ onLogin }: LoginScreenProps) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const canSubmit = !submitting && username.trim() !== "" && password !== "";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setErrorMessage("");
    try {
      await onLogin(username.trim(), password);
    } catch (error) {
      if (error instanceof Error && error.message === "HTTP 401") {
        setErrorMessage("账号或密码错误。");
      } else if (error instanceof Error && error.message === "HTTP 429") {
        setErrorMessage("尝试次数过多，请稍后再试。");
      } else {
        setErrorMessage("登录失败，请检查网络后重试。");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className={styles.screen}>
      <section className={styles.card} aria-label="登录 Forma">
        <div className={styles.brand}>
          <img alt="" src="/forma-192.png" width={56} height={56} />
          <h1>Forma</h1>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="login-username">账号</label>
            <input
              id="login-username"
              type="text"
              value={username}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              disabled={submitting}
              onChange={(event) => {
                setUsername(event.target.value);
                if (errorMessage) setErrorMessage("");
              }}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="login-password">密码</label>
            <input
              id="login-password"
              type="password"
              value={password}
              autoComplete="current-password"
              disabled={submitting}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errorMessage) setErrorMessage("");
              }}
            />
          </div>

          {errorMessage && (
            <p className={styles.error} role="alert">
              {errorMessage}
            </p>
          )}

          <button className={styles.submit} type="submit" disabled={!canSubmit}>
            {submitting ? "登录中…" : "登录"}
          </button>
        </form>
      </section>
    </main>
  );
};
