import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import "dayjs/locale/zh-cn";
import { useState } from "react";
import type { DailyRecord } from "@/api/records/model";
import { RecordEditor } from "@/features/records";
import {
  mealLabels,
  recordLabels,
  recordStatusMessages,
  RecordKind,
  RecordLoadState,
} from "@/features/records/data";
import { recentRecordLimit, recordUtcOffsetHours } from "./data";
import type { HomePageProps } from "./model";
import styles from "./HomePage.module.scss";

dayjs.extend(utc);

const getLocalTime = (value?: number) =>
  dayjs.utc(value).add(recordUtcOffsetHours, "hour").locale("zh-cn");

const describeRecord = (record: DailyRecord) => {
  if (record.kind === RecordKind.Weight) return `${record.kilograms} kg`;

  if (record.kind === RecordKind.Nutrition) {
    return `${mealLabels[record.meal]} · ${record.description}`;
  }

  const loadText = record.loadKilograms === undefined ? "" : ` · ${record.loadKilograms} kg`;
  return `${record.exercise} · ${record.setCount} 组 × ${record.repetitionsPerSet} 次${loadText}`;
};

export const HomePage = ({ records, loadState, onReload, onSave, onDelete }: HomePageProps) => {
  const [recordEditorKind, setRecordEditorKind] = useState<RecordKind>();
  const [showAll, setShowAll] = useState(false);
  const [deletingId, setDeletingId] = useState<number>();
  const [deleteError, setDeleteError] = useState(false);

  const openRecordEditor = (kind: RecordKind) => {
    setDeleteError(false);
    setRecordEditorKind(kind);
  };

  const handleReload = () => {
    setDeleteError(false);
    onReload();
  };

  const handleDelete = async (id: number) => {
    if (deletingId !== undefined) return;
    if (!window.confirm("确定删除这条记录吗？")) return;

    setDeletingId(id);
    setDeleteError(false);
    try {
      await onDelete(id);
    } catch {
      setDeleteError(true);
    } finally {
      setDeletingId(undefined);
    }
  };

  const now = getLocalTime();
  const today = now.format("YYYY-MM-DD");
  const yesterday = now.subtract(1, "day").format("YYYY-MM-DD");
  const todayRecords = records.filter((record) => record.recordDate === today);
  const loading = loadState === RecordLoadState.Loading;
  const emptyMetric = loadState === RecordLoadState.Ready ? "未记录" : "—";
  const todayWeightRecord = todayRecords.find((record) => record.kind === RecordKind.Weight);
  const todayNutritionCount = todayRecords.filter((record) => record.kind === RecordKind.Nutrition).length;
  const todayTrainingSetCount = todayRecords.reduce(
    (total, record) => total + (record.kind === RecordKind.Training ? record.setCount : 0),
    0,
  );
  const visibleRecords = showAll ? records : records.slice(0, recentRecordLimit);

  const groupedRecords: Array<{ date: string; label: string; items: DailyRecord[] }> = [];
  for (const record of visibleRecords) {
    const lastGroup = groupedRecords.at(-1);
    if (lastGroup?.date === record.recordDate) {
      lastGroup.items.push(record);
      continue;
    }

    let label = dayjs(record.recordDate).format("M月D日");
    if (record.recordDate === today) label = "今天";
    if (record.recordDate === yesterday) label = "昨天";

    groupedRecords.push({
      date: record.recordDate,
      label,
      items: [record],
    });
  }

  const quickCards = [
    {
      kind: RecordKind.Weight,
      value: todayWeightRecord?.kilograms,
      unit: "kg",
      action: todayWeightRecord ? "修改" : "记录",
    },
    {
      kind: RecordKind.Nutrition,
      value: todayNutritionCount || undefined,
      unit: "条",
      action: "记录",
    },
  ];

  return (
    <main className={styles.workspace}>
      <header className={styles.pageHeading}>
        <h1>今天</h1>
        <time className={styles.today} dateTime={today}>
          {now.format("M月D日 dddd")}
        </time>
      </header>

      <div className={styles.overview}>
        <section className={styles.training} aria-labelledby="training-heading">
          <div className={styles.trainingInfo}>
            <h2 id="training-heading">今日训练</h2>
            <p className={styles.metric}>
              {todayTrainingSetCount ? (
                <>
                  {todayTrainingSetCount} <span>组</span>
                </>
              ) : (
                emptyMetric
              )}
            </p>
          </div>
          <button
            className={styles.primary}
            type="button"
            disabled={loading}
            onClick={() => openRecordEditor(RecordKind.Training)}
          >
            ＋ 记录训练
          </button>
        </section>

        <div className={styles.quickRecords}>
          {quickCards.map(({ kind, value, unit, action }) => {
            const headingId = `record-${kind}-heading`;
            return (
              <section key={kind} className={styles.quickCard} aria-labelledby={headingId}>
                <div>
                  <h2 id={headingId}>{recordLabels[kind]}</h2>
                  <p className={styles.metric}>
                    {value === undefined ? (
                      emptyMetric
                    ) : (
                      <>
                        {value} <span>{unit}</span>
                      </>
                    )}
                  </p>
                </div>
                <button
                  className={styles.quickAction}
                  type="button"
                  disabled={loading}
                  onClick={() => openRecordEditor(kind)}
                >
                  {action}{recordLabels[kind]} →
                </button>
              </section>
            );
          })}
        </div>
      </div>

      <section aria-labelledby="records-heading" aria-busy={loading}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.historyHeading} id="records-heading">
            最近记录
          </h2>
          {records.length > recentRecordLimit && (
            <button
              className={styles.quickAction}
              type="button"
              onClick={() => setShowAll((expanded) => !expanded)}
            >
              {showAll ? "收起" : `全部 (${records.length})`}
            </button>
          )}
        </div>

        {deleteError && (
          <p className={styles.deleteError} role="alert">
            删除记录失败，请稍后重试。
          </p>
        )}

        {(loadState === RecordLoadState.Error || visibleRecords.length === 0) && (
          <div className={styles.empty} role={loadState === RecordLoadState.Error ? "alert" : undefined}>
            <span>{recordStatusMessages[loadState]}</span>
            {loadState === RecordLoadState.Error && (
              <button className={styles.quickAction} type="button" onClick={handleReload}>
                重试
              </button>
            )}
          </div>
        )}

        {groupedRecords.length > 0 && (
          <div className={styles.timeline}>
            {groupedRecords.map((group) => (
              <div key={group.date} className={styles.dayGroup}>
                <h3 className={styles.dayLabel}>{group.label}</h3>
                <ul className={styles.recordList}>
                  {group.items.map((record) => (
                    <li key={record.id} className={styles.record}>
                      <span className={styles.recordKind}>{recordLabels[record.kind]}</span>
                      <p>{describeRecord(record)}</p>
                      <time dateTime={dayjs.utc(record.recordedAt).toISOString()}>
                        {getLocalTime(record.recordedAt).format("HH:mm")}
                      </time>
                      <button
                        className={styles.deleteButton}
                        type="button"
                        aria-label="删除记录"
                        disabled={deletingId !== undefined}
                        onClick={() => handleDelete(record.id)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {recordEditorKind !== undefined && (
        <RecordEditor
          kind={recordEditorKind}
          currentWeight={todayWeightRecord?.kilograms}
          onSave={onSave}
          onClose={() => setRecordEditorKind(undefined)}
        />
      )}
    </main>
  );
};
