import { useCallback, useEffect, useState } from "react";
import { deleteRecord, listRecords, submitRecord } from "@/api/records";
import type { DailyRecord, RecordDraft } from "@/api/records/model";
import { RecordLoadState } from "@/features/records/data";

export const useRecords = () => {
  const [records, setRecords] = useState<DailyRecord[]>([]);
  const [loadState, setLoadState] = useState<RecordLoadState>(RecordLoadState.Loading);

  const fetchRecords = useCallback(async () => {
    try {
      setRecords(await listRecords());
      setLoadState(RecordLoadState.Ready);
    } catch {
      setLoadState(RecordLoadState.Error);
    }
  }, []);

  useEffect(() => {
    // 规避 oxlint react/set-state-in-effect 对跨函数 async 调用的误报
    (async () => {
      await fetchRecords();
    })();
  }, [fetchRecords]);

  const reloadRecords = async () => {
    setLoadState(RecordLoadState.Loading);
    await fetchRecords();
  };

  const saveRecord = async (draft: RecordDraft) => {
    await submitRecord(draft);
    await fetchRecords();
  };

  const removeRecord = async (id: number) => {
    try {
      await deleteRecord(id);
    } catch (error) {
      if (error instanceof Error && error.message === "HTTP 404") {
        await fetchRecords();
        return;
      }
      throw error;
    }

    await fetchRecords();
  };

  return { records, loadState, refreshRecords: fetchRecords, reloadRecords, saveRecord, removeRecord };
};
