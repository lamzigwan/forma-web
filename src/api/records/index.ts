import { http } from "@/utils/http";
import type { DailyRecord } from "./model";

const recordsPath = "/api/records";

export const listRecords = () => http.get<DailyRecord[]>(recordsPath);

export const deleteRecord = (id: number) => http.del(`${recordsPath}/${id}`);
