import type { DailyRecord, RecordDraft } from "@/api/records/model";
import type { RecordLoadState } from "@/features/records/data";

export type HomePageProps = {
  records: DailyRecord[];
  loadState: RecordLoadState;
  onReload: () => Promise<void>;
  onSave: (draft: RecordDraft) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
};
