import { useState } from "react";
import type { AuthUser } from "@/api/auth/model";
import { LoginScreen } from "@/features/auth";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ChatPanel } from "@/features/chat";
import { useRecords } from "@/features/records/hooks/useRecords";
import { HomePage } from "@/pages/home";
import { AppTab } from "./data";
import styles from "./App.module.scss";

const AuthenticatedApp = ({ user, onLogout }: { user: AuthUser; onLogout: () => void }) => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.Chat);
  const { records, loadState, refreshRecords, reloadRecords, removeRecord } = useRecords();

  return (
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

      <div className={styles.content}>
        <div className={`${styles.tabPane} ${styles.tabPaneStatic}`} hidden={activeTab !== AppTab.Chat}>
          <ChatPanel active={activeTab === AppTab.Chat} onRecordsChanged={refreshRecords} />
        </div>
        <div className={styles.tabPane} hidden={activeTab !== AppTab.Records}>
          <HomePage records={records} loadState={loadState} onReload={reloadRecords} onDelete={removeRecord} />
        </div>
      </div>

      <nav className={styles.tabbar} aria-label="主导航">
        <button
          className={`${styles.tabButton} ${activeTab === AppTab.Chat ? styles.tabActive : ""}`}
          type="button"
          aria-current={activeTab === AppTab.Chat ? "page" : undefined}
          onClick={() => setActiveTab(AppTab.Chat)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8A2.5 2.5 0 0 1 17.5 16H9l-4.2 3.5A.5.5 0 0 1 4 19.1V5.5Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          <span>对话</span>
        </button>

        <button
          className={`${styles.tabButton} ${activeTab === AppTab.Records ? styles.tabActive : ""}`}
          type="button"
          aria-current={activeTab === AppTab.Records ? "page" : undefined}
          onClick={() => setActiveTab(AppTab.Records)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 17V7m4 10V10m4 7V5m4 12v-5m4 5v-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span>记录</span>
        </button>
      </nav>
    </div>
  );
};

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
