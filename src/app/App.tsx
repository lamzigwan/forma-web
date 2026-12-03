import type { AuthUser } from "@/api/auth/model";
import { LoginScreen } from "@/features/auth";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ChatPanel } from "@/features/chat";
import styles from "./App.module.scss";

const AuthenticatedApp = ({ user, onLogout }: { user: AuthUser; onLogout: () => void }) => (
  <div className={styles.shell}>
    <header className={styles.topbar}>
      <span className={styles.brand}>
        <img alt="" src="/forma-192.png" width={28} height={28} />
        Forma
      </span>
      <div className={styles.account}>
        <span className={styles.userName}>{user.displayName}</span>
        <button className={styles.logoutButton} type="button" onClick={onLogout}>
          退出
        </button>
      </div>
    </header>

    <main className={styles.content}>
      <ChatPanel />
    </main>
  </div>
);

export const App = () => {
  const { user, checking, sessionError, retrySession, signIn, signOut } = useAuth();

  if (checking) return <div className={styles.loadingScreen} aria-busy="true" />;
  if (sessionError) {
    return (
      <main className={styles.retryScreen}>
        <p role="alert">无法连接服务器，请检查网络后重试。</p>
        <div className={styles.retryActions}>
          <button className={styles.retryButton} type="button" onClick={retrySession}>
            重试
          </button>
          <button className={styles.logoutButton} type="button" onClick={signOut}>
            切换账号
          </button>
        </div>
      </main>
    );
  }
  if (!user) return <LoginScreen onLogin={signIn} />;

  return <AuthenticatedApp key={user.id} user={user} onLogout={signOut} />;
};
