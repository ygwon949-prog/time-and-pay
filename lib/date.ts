import type { DayOfWeek } from "@/types";
import { DAYS_OF_WEEK } from "@/constants/categories";

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatDateToYMD(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayYMD(): string {
  return formatDateToYMD(new Date());
}

export function getCurrentMonthYM(): string {
  return getTodayYMD().slice(0, 7);
}

export function getCurrentMinuteOfDay(): number {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

export function parseYMD(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function isValidYMD(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseYMD(value);
  return formatDateToYMD(parsed) === value;
}

export function isValidYM(value: string | null | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}$/.test(value)) return false;
  const [, m] = value.split("-").map(Number);
  return m >= 1 && m <= 12;
}

export function addDays(dateStr: string, offsetDays: number): string {
  const dt = parseYMD(dateStr);
  dt.setDate(dt.getDate() + offsetDays);
  return formatDateToYMD(dt);
}

export function addMonths(monthStr: string, offsetMonths: number): string {
  const [y, m] = monthStr.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1 + offsetMonths, 1);
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
}

export function getDaysInMonth(monthStr: string): number {
  const [y, m] = monthStr.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

export function getDayOfWeek(dateStr: string): DayOfWeek {
  const jsDay = parseYMD(dateStr).getDay();
  const found = DAYS_OF_WEEK.find((d) => d.jsDay === jsDay);
  return found ? found.code : "mon";
}

export function getDayOfWeekKorean(dateStr: string): string {
  const code = getDayOfWeek(dateStr);
  return DAYS_OF_WEEK.find((d) => d.code === code)?.shortLabel ?? "월";
}

export function getDayOfWeekFullKorean(dateStr: string): string {
  const code = getDayOfWeek(dateStr);
  return DAYS_OF_WEEK.find((d) => d.code === code)?.fullLabel ?? "월요일";
}

export function formatDateDisplay(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${y}. ${m}. ${d} (${getDayOfWeekKorean(dateStr)})`;
}

export function formatMonthDisplay(monthStr: string): string {
  const [y, m] = monthStr.split("-");
  return `${y}년 ${Number(m)}월`;
}

/**
 * 선택한 날짜가 속한 주(월~일) 7일의 날짜 배열을 반환합니다.
 */
export function getWeekDatesMonToSun(dateStr: string): Array<{ date: string; dayOfWeek: DayOfWeek }> {
  const dt = parseYMD(dateStr);
  const jsDay = dt.getDay(); // 0=Sun, 1=Mon...
  const diffToMon = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = addDays(dateStr, diffToMon);
  return DAYS_OF_WEEK.map((meta, idx) => ({
    date: addDays(monday, idx),
    dayOfWeek: meta.code,
  }));
}

export function formatMinutes(minute: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(minute)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

export function snapMinutes(minute: number, step = 15, mode: "round" | "floor" = "round"): number {
  const fn = mode === "floor" ? Math.floor : Math.round;
  return fn(minute / step) * step;
}

export function getMonthCalendarCells(monthStr: string): Array<{ date: string; inMonth: boolean }> {
  const [y, m] = monthStr.split("-").map(Number);
  const firstDay = new Date(y, m - 1, 1);
  const startOffset = firstDay.getDay(); // 0=Sun
  const startDate = addDays(`${monthStr}-01`, -startOffset);
  return Array.from({ length: 42 }, (_, i) => {
    const date = addDays(startDate, i);
    return {
      date,
      inMonth: date.startsWith(monthStr),
    };
  });
}
