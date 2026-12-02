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
import { useRecords } from "@/features/records/hooks/useRecords";
import { recentRecordLimit, recordUtcOffsetHours } from "./data";
import styles from "./HomePage.module.scss";

dayjs.extend(utc);

const getLocalTime = (value?: number) =>
  dayjs.utc(value).add(recordUtcOffsetHours, "hour").locale("zh-cn");

export const HomePage = () => {
  const { records, loadState, reloadRecords, saveRecord } = useRecords();
  const [recordEditorKind, setRecordEditorKind] = useState<RecordKind>();
  const [showAll, setShowAll] = useState(false);

  const now = getLocalTime();
  const today = now.format("YYYY-MM-DD");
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
      unit: "条记录",
      action: "记录",
    },
  ];

  const describeRecord = (record: DailyRecord) => {
    if (record.kind === RecordKind.Weight) return `${record.kilograms} kg`;

    if (record.kind === RecordKind.Nutrition) {
      return `${mealLabels[record.meal]} · ${record.description}`;
    }

    const loadText = record.loadKilograms === undefined ? "" : ` · ${record.loadKilograms} kg`;
    return `${record.exercise} · ${record.setCount} 组 × ${record.repetitionsPerSet} 次${loadText}`;
  };

  return (
    <main className={styles.workspace}>
      <header className={styles.pageHeading}>
        <div>
          <time className={styles.today} dateTime={today}>
            {now.format("M月D日dddd")}
          </time>
          <h1>今天</h1>
        </div>
        <a className={styles.historyLink} href="#records-heading">
          最近记录 <span aria-hidden="true">↓</span>
        </a>
      </header>

      <div className={styles.overview}>
        <section className={styles.training} aria-labelledby="training-heading">
          <div className={styles.trainingBody}>
            <h2 id="training-heading">今日训练</h2>
            <p>{todayTrainingSetCount ? `已记录 ${todayTrainingSetCount} 组` : emptyMetric}</p>
            <button
              className={styles.primary}
              type="button"
              disabled={loading}
              onClick={() => setRecordEditorKind(RecordKind.Training)}
            >
              <span aria-hidden="true">＋</span> 记录训练
            </button>
          </div>
        </section>

        <div className={styles.quickRecords}>
          {quickCards.map(({ kind, value, unit, action }) => {
            const headingId = `record-${kind}-heading`;
            return (
              <section key={kind} className={styles.quickCard} aria-labelledby={headingId}>
                <div>
                  <h2 id={headingId}>{recordLabels[kind]}</h2>
                  <p className={styles.metric}>
                    {value === undefined ? emptyMetric : <>{value} <span>{unit}</span></>}
                  </p>
                </div>
                <button
                  className={styles.quickAction}
                  type="button"
                  disabled={loading}
                  onClick={() => setRecordEditorKind(kind)}
                >
                  {action}{recordLabels[kind]} <span aria-hidden="true">→</span>
                </button>
              </section>
            );
          })}
        </div>
      </div>

      <section aria-labelledby="records-heading" aria-busy={loading}>
        <h2 className={styles.historyHeading} id="records-heading">最近记录</h2>
        {(loadState === RecordLoadState.Error || visibleRecords.length === 0) && (
          <div className={styles.empty} role={loadState === RecordLoadState.Error ? "alert" : undefined}>
            <span>{recordStatusMessages[loadState]}</span>
            {loadState === RecordLoadState.Error && (
              <button className={styles.quickAction} type="button" onClick={reloadRecords}>
                重试
              </button>
            )}
          </div>
        )}
        {visibleRecords.length > 0 && (
          <ul className={styles.recordList}>
            {visibleRecords.map((record) => (
              <li key={record.id} className={styles.record}>
                <span className={styles.recordKind}>
                  {recordLabels[record.kind]}
                </span>
                <p>{describeRecord(record)}</p>
                <time dateTime={dayjs.utc(record.recordedAt).toISOString()}>
                  {getLocalTime(record.recordedAt).format("M/D HH:mm")}
                </time>
              </li>
            ))}
          </ul>
        )}
        {records.length > recentRecordLimit && (
          <button
            className={styles.quickAction}
            type="button"
            onClick={() => setShowAll((expanded) => !expanded)}
          >
            {showAll ? "收起记录" : "查看全部记录"}
          </button>
        )}
      </section>

      {recordEditorKind !== undefined && (
        <RecordEditor
          kind={recordEditorKind}
          currentWeight={todayWeightRecord?.kilograms}
          onSave={saveRecord}
          onClose={() => setRecordEditorKind(undefined)}
        />
      )}
    </main>
  );
};
