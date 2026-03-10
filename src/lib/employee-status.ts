import { RecordType } from "@prisma/client";

export type EmployeeStatus = "no_record" | "working" | "on_break" | "done";

export function getEmployeeStatus(
  lastType: RecordType | null
): EmployeeStatus {
  if (!lastType) return "no_record";
  if (lastType === "IN" || lastType === "BREAK_END") return "working";
  if (lastType === "BREAK_START") return "on_break";
  return "done"; // OUT
}

export const STATUS_LABEL: Record<EmployeeStatus, string> = {
  no_record: "Sem registro",
  working:   "Trabalhando",
  on_break:  "Em pausa",
  done:      "Saiu",
};

export const STATUS_COLOR: Record<EmployeeStatus, string> = {
  no_record: "bg-red-100 text-red-700",
  working:   "bg-green-100 text-green-700",
  on_break:  "bg-yellow-100 text-yellow-700",
  done:      "bg-gray-100 text-gray-600",
};
