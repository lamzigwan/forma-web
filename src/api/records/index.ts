import { http } from "@/utils/http";
import type { DailyRecord, RecordDraft } from "./model";

const recordsPath = "/api/records";

export const listRecords = () => http.get<DailyRecord[]>(recordsPath);

export const submitRecord = (record: RecordDraft) => http.post(recordsPath, record);

export const deleteRecord = (id: number) => http.del(`${recordsPath}/${id}`);
