import dayjs from "dayjs";
import { useId, useState } from "react";
import type { DailyRecord } from "@/api/records/model";
import { RecordKind, RecordLoadState } from "@/features/records/data";
import { WeightChartRange, weightChartRanges } from "@/pages/home/data";
import styles from "./WeightTrendChart.module.scss";

type WeightTrendChartProps = {
  records: DailyRecord[];
  loadState: RecordLoadState;
  today: string;
};

const chartWidth = 320;
const chartHeight = 148;
const paddingTop = 16;
const paddingBottom = 26;
const paddingLeft = 38;
const paddingRight = 14;

export const WeightTrendChart = ({ records, loadState, today }: WeightTrendChartProps) => {
  const [range, setRange] = useState<WeightChartRange>(WeightChartRange.ThirtyDays);
  const gradientId = useId();

  const cutoffDate = dayjs(today).subtract(range - 1, "day").format("YYYY-MM-DD");
  const points = records
    .filter(
      (record): record is Extract<DailyRecord, { kind: RecordKind.Weight }> =>
        record.kind === RecordKind.Weight && record.recordDate >= cutoffDate,
    )
    .sort((a, b) => a.recordedAt - b.recordedAt);

  const firstPoint = points.at(0);
  const latestPoint = points.at(-1);
  const deltaValue =
    firstPoint && latestPoint && points.length >= 2
      ? Number((latestPoint.kilograms - firstPoint.kilograms).toFixed(2))
      : undefined;
  const deltaLabel =
    deltaValue === undefined ? undefined : `${deltaValue > 0 ? "+" : ""}${deltaValue} kg`;

  const plotWidth = chartWidth - paddingLeft - paddingRight;
  const plotHeight = chartHeight - paddingTop - paddingBottom;
  const values = points.map((point) => point.kilograms);
  const rawMin = values.length > 0 ? Math.min(...values) : 0;
  const rawMax = values.length > 0 ? Math.max(...values) : 0;
  const span = rawMax - rawMin;
  const margin = span < 0.4 ? 0.5 : span * 0.18;
  const minVal = Math.max(0, rawMin - margin);
  const maxVal = rawMax + margin;

  const firstTime = firstPoint ? dayjs(firstPoint.recordDate).valueOf() : 0;
  const lastTime = latestPoint ? dayjs(latestPoint.recordDate).valueOf() : 0;
  const timeSpan = lastTime - firstTime;

  const coords = points.map((point, index) => {
    let xRatio = 0.5;
    if (points.length > 1) {
      xRatio = timeSpan > 0 ? (dayjs(point.recordDate).valueOf() - firstTime) / timeSpan : index / (points.length - 1);
    }
    const x = paddingLeft + xRatio * plotWidth;
    const yRatio = maxVal === minVal ? 0.5 : (point.kilograms - minVal) / (maxVal - minVal);
    const y = paddingTop + (1 - yRatio) * plotHeight;
    return { x, y, point };
  });

  const linePath = coords.map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const baselineY = paddingTop + plotHeight;
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
      : "";

  const emptyMessage =
    loadState === RecordLoadState.Loading
      ? "正在加载趋势…"
      : loadState === RecordLoadState.Error
        ? "暂无法加载趋势"
        : "在对话中发体重给 Forma，自动生成趋势曲线";

  return (
    <section className={styles.card} aria-labelledby="weight-trend-heading">
      <div className={styles.header}>
        <div className={styles.titleGroup}>
          <h2 id="weight-trend-heading">体重趋势</h2>
          {deltaLabel && <span className={styles.delta}>{deltaLabel}</span>}
        </div>
        <div className={styles.rangeTabs} role="group" aria-label="趋势时间范围">
          {weightChartRanges.map(({ value, label }) => (
            <button
              key={value}
              className={`${styles.rangeButton} ${range === value ? styles.rangeActive : ""}`}
              type="button"
              aria-pressed={range === value}
              onClick={() => setRange(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <svg
          className={styles.chart}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          role="img"
          aria-label={`近 ${range} 天体重趋势`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a8c7fa" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#a8c7fa" stopOpacity="0" />
            </linearGradient>
          </defs>

          <line className={styles.gridLine} x1={paddingLeft} y1={paddingTop} x2={chartWidth - paddingRight} y2={paddingTop} />
          <line className={styles.gridLine} x1={paddingLeft} y1={baselineY} x2={chartWidth - paddingRight} y2={baselineY} />

          <text className={styles.axisLabel} x={paddingLeft - 6} y={paddingTop + 4} textAnchor="end">
            {maxVal.toFixed(1)}
          </text>
          <text className={styles.axisLabel} x={paddingLeft - 6} y={baselineY + 3} textAnchor="end">
            {minVal.toFixed(1)}
          </text>

          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
          {coords.length >= 2 && <path className={styles.linePath} d={linePath} />}

          {coords.map(({ x, y, point }, index) => {
            const isLatest = index === coords.length - 1;
            return (
              <circle
                key={point.id}
                className={isLatest ? styles.pointLatest : styles.point}
                cx={x}
                cy={y}
                r={isLatest ? 4.2 : 2.8}
              />
            );
          })}

          {points.length === 1 ? (
            <text className={styles.axisLabel} x={paddingLeft + plotWidth / 2} y={chartHeight - 4} textAnchor="middle">
              {dayjs(points[0].recordDate).format("M/D")} · {points[0].kilograms} kg
            </text>
          ) : (
            <>
              <text className={styles.axisLabel} x={paddingLeft} y={chartHeight - 4} textAnchor="start">
                {dayjs(points[0].recordDate).format("M/D")}
              </text>
              <text className={styles.axisLabel} x={chartWidth - paddingRight} y={chartHeight - 4} textAnchor="end">
                {dayjs(points[points.length - 1].recordDate).format("M/D")}
              </text>
            </>
          )}
        </svg>
      )}
    </section>
  );
};
