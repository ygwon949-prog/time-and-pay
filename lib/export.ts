import { formatMinutes } from "@/lib/date";
import type { ExportDataset, ExpensePin, RoutineBlock } from "@/types";

/**
 * RFC 4180 규칙에 따라 쉼표, 줄바꿈, 큰따옴표를 안전하게 이스케이프합니다.
 */
function escapeCsvCell(value: string | number | boolean | undefined | null): string {
  if (value === undefined || value === null) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExpensesCsv(expenses: ExpensePin[]): string {
  const header = [
    "date",
    "time",
    "title",
    "amount",
    "expenseCategory",
    "activityType",
    "isActivityOverridden",
    "memo",
  ];

  const sorted = [...expenses].sort(
    (a, b) => a.date.localeCompare(b.date) || a.minute - b.minute,
  );

  const rows = sorted.map((e) =>
    [
      e.date,
      formatMinutes(e.minute),
      e.title,
      e.amount,
      e.expenseCategory,
      e.linkedActivityType,
      e.isActivityOverridden ? "true" : "false",
      e.memo ?? "",
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  // UTF-8 BOM for Microsoft Excel Korean compatibility (PRD FR-09.2)
  return `\uFEFF${[header.join(","), ...rows].join("\r\n")}`;
}

export function buildRoutinesCsv(routines: RoutineBlock[]): string {
  const header = [
    "date",
    "startTime",
    "endTime",
    "durationMinutes",
    "activityType",
    "title",
    "memo",
  ];

  const sorted = [...routines].sort(
    (a, b) => a.date.localeCompare(b.date) || a.startMinute - b.startMinute,
  );

  const rows = sorted.map((r) =>
    [
      r.date,
      formatMinutes(r.startMinute),
      formatMinutes(r.endMinute),
      r.endMinute - r.startMinute,
      r.activityType,
      r.title,
      r.memo ?? "",
    ]
      .map(escapeCsvCell)
      .join(","),
  );

  return `\uFEFF${[header.join(","), ...rows].join("\r\n")}`;
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadExportJson(dataset: ExportDataset, todayStr: string): void {
  const filename = `time-and-pay-export-${todayStr}.json`;
  downloadTextFile(
    filename,
    JSON.stringify(dataset, null, 2),
    "application/json;charset=utf-8",
  );
}
