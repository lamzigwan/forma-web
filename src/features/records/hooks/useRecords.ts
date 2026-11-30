import { useEffect, useState } from "react";
import { listRecords, submitRecord } from "@/api/records";
import type { DailyRecord, RecordDraft } from "@/api/records/model";
import { RecordLoadState } from "@/features/records/data";

export const useRecords = () => {
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [loadState, setLoadState] = useState<RecordLoadState>(RecordLoadState.Loading);

  useEffect(() => {
    const load = async () => {
      try {
        setRecords(await listRecords());
        setLoadState(RecordLoadState.Ready);
      } catch {
        setLoadState(RecordLoadState.Error);
      }
    };

    load();
  }, []);

  const saveRecord = async (draft: RecordDraft) => {
    await submitRecord(draft);

    try {
      setRecords(await listRecords());
      setLoadState(RecordLoadState.Ready);
    } catch {
      setLoadState(RecordLoadState.Error);
    }
  };

  return { records, loadState, saveRecord };
};
