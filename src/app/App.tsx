import { useState } from "react";
import { ChatPanel } from "@/features/chat";
import { PwaInstall } from "@/features/pwa-install";
import { useRecords } from "@/features/records/hooks/useRecords";
import { HomePage } from "@/pages/home";
import { AppTab } from "./data";
import styles from "./App.module.scss";

export const App = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.Chat);
  const { records, loadState, refreshRecords, reloadRecords, saveRecord, removeRecord } = useRecords();

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <span className={styles.brand}>
          <img alt="" src="/forma-192.png" width={28} height={28} />
          Forma
        </span>
        <PwaInstall />
      </header>

      <div className={styles.content}>
        <div className={`${styles.tabPane} ${styles.tabPaneStatic}`} hidden={activeTab !== AppTab.Chat}>
          <ChatPanel active={activeTab === AppTab.Chat} onRecordsChanged={refreshRecords} />
        </div>
        <div className={styles.tabPane} hidden={activeTab !== AppTab.Records}>
          <HomePage
            records={records}
            loadState={loadState}
            onReload={reloadRecords}
            onSave={saveRecord}
            onDelete={removeRecord}
          />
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
