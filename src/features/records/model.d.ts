import type { RecordDraft } from "@/api/records/model";
import type { RecordKind } from "./data";

export type RecordEditorProps = {
  kind: RecordKind;
  currentWeight?: number;
  onSave: (draft: RecordDraft) => Promise<void>;
  onClose: () => void;
};
