import type { DailyRecord } from "@/api/records/model";
import type { RecordLoadState } from "@/features/records/data";

export type HomePageProps = {
  records: DailyRecord[];
  loadState: RecordLoadState;
  onReload: () => Promise<void>;
  onDelete: (id: number) => Promise<void>;
};
