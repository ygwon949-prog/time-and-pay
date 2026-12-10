import type {
  ActivityType,
  ExpensePin,
  MonthlyBudget,
  RoutineActivityType,
  RoutineBlock,
  TemplateRoutineSlot,
} from "@/types";
import { addDays, formatMinutes, getDaysInMonth } from "@/lib/date";

export interface TimeInterval {
  id?: string;
  startMinute: number;
  endMinute: number;
  title?: string;
}

/**
 * [startMinute, endMinute) 반개구간 겹침 여부를 검사합니다.
 */
export function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function findOverlappingBlock<T extends TimeInterval>(
  startMinute: number,
  endMinute: number,
  existing: T[],
  ignoreId?: string,
): T | null {
  for (const item of existing) {
    if (ignoreId && item.id === ignoreId) continue;
    if (intervalsOverlap(startMinute, endMinute, item.startMinute, item.endMinute)) {
      return item;
    }
  }
  return null;
}

export interface RoutineDraftInput {
  date: string;
  startMinute: number;
  endMinute: number;
  isNextDay?: boolean;
  activityType: RoutineActivityType;
  title: string;
  memo?: string;
}

export interface SplitRoutinePlan {
  segments: Array<{
    date: string;
    startMinute: number;
    endMinute: number;
  }>;
  isSplit: boolean;
}

/**
 * 자정(00:00)을 넘는 일과를 당일(start~1440)과 익일(0~end)로 자동 분할 계획합니다.
 */
export function planRoutineSegments(input: {
  date: string;
  startMinute: number;
  endMinute: number;
  isNextDay?: boolean;
}): SplitRoutinePlan {
  const start = Math.max(0, Math.min(1425, input.startMinute));
  const rawEnd = Math.max(0, Math.min(1440, input.endMinute));
  const crossesMidnight = Boolean(input.isNextDay) || rawEnd <= start;

  if (!crossesMidnight) {
    return {
      isSplit: false,
      segments: [{ date: input.date, startMinute: start, endMinute: rawEnd }],
    };
  }

  const segments: Array<{ date: string; startMinute: number; endMinute: number }> = [
    { date: input.date, startMinute: start, endMinute: 1440 },
  ];

  if (rawEnd > 0) {
    segments.push({
      date: addDays(input.date, 1),
      startMinute: 0,
      endMinute: rawEnd,
    });
  }

  return {
    isSplit: segments.length > 1,
    segments,
  };
}

/**
 * 지출 시각(minute)에 해당하는 일과 블록의 activityType을 자동 매칭합니다.
 * 조건: block.startMinute <= expense.minute < block.endMinute
 */
export function matchExpenseActivity(
  minute: number,
  routines: RoutineBlock[],
): { activityType: ActivityType; matchedBlock: RoutineBlock | null } {
  const matched =
    routines.find((block) => block.startMinute <= minute && minute < block.endMinute) ?? null;
  return {
    activityType: matched ? matched.activityType : "unassigned",
    matchedBlock: matched,
  };
}

/**
 * 일과 변경 후 수동 오버라이드되지 않은 지출들의 linkedActivityType을 재계산합니다.
 */
export function recalculateAutoMatchedExpenses(
  routines: RoutineBlock[],
  expenses: ExpensePin[],
  now: number,
): ExpensePin[] {
  const changed: ExpensePin[] = [];
  for (const exp of expenses) {
    if (exp.isActivityOverridden) continue;
    const { activityType } = matchExpenseActivity(exp.minute, routines);
    if (exp.linkedActivityType !== activityType) {
      changed.push({
        ...exp,
        linkedActivityType: activityType,
        updatedAt: now,
      });
    }
  }
  return changed;
}

/**
 * 리사이즈 시 최소 길이(15분), 0~1440 경계, 인접 블록 경계 자동 클램핑을 적용합니다.
 */
export function clampResizeBounds(
  block: RoutineBlock,
  edge: "top" | "bottom",
  targetMinute: number,
  otherBlocks: RoutineBlock[],
): { startMinute: number; endMinute: number } {
  const MIN_DURATION = 15;
  if (edge === "top") {
    const prevMaxEnd = otherBlocks
      .filter((b) => b.id !== block.id && b.endMinute <= block.startMinute)
      .reduce((max, b) => Math.max(max, b.endMinute), 0);
    const clamped = Math.max(prevMaxEnd, Math.min(block.endMinute - MIN_DURATION, targetMinute));
    return { startMinute: clamped, endMinute: block.endMinute };
  } else {
    const nextMinStart = otherBlocks
      .filter((b) => b.id !== block.id && b.startMinute >= block.endMinute)
      .reduce((min, b) => Math.min(min, b.startMinute), 1440);
    const clamped = Math.min(nextMinStart, Math.max(block.startMinute + MIN_DURATION, targetMinute));
    return { startMinute: block.startMinute, endMinute: clamped };
  }
}

export interface ExpenseCluster {
  id: string;
  anchorMinute: number;
  expenses: ExpensePin[];
  totalAmount: number;
}

/**
 * 15분 이내 근접 지출을 클러스터링합니다. (PRD FR-03.3)
 */
export function clusterExpensesByTime(
  expenses: ExpensePin[],
  windowMinutes = 15,
): ExpenseCluster[] {
  const sorted = [...expenses].sort((a, b) => a.minute - b.minute || a.createdAt - b.createdAt);
  const clusters: ExpenseCluster[] = [];

  for (const exp of sorted) {
    const last = clusters[clusters.length - 1];
    if (last && exp.minute - last.anchorMinute <= windowMinutes) {
      last.expenses.push(exp);
      last.totalAmount += exp.amount;
    } else {
      clusters.push({
        id: `cluster-${exp.id}`,
        anchorMinute: exp.minute,
        expenses: [exp],
        totalAmount: exp.amount,
      });
    }
  }

  return clusters;
}

export type BudgetStatus = "normal" | "warning" | "exceeded" | "unset";

export function getBudgetUsage(spent: number, budget?: number): {
  ratio: number;
  percentage: number;
  remaining: number;
  status: BudgetStatus;
} {
  if (!budget || budget <= 0) {
    return { ratio: 0, percentage: 0, remaining: 0, status: "unset" };
  }
  const ratio = spent / budget;
  const percentage = Math.round(ratio * 100);
  const remaining = budget - spent;
  const status: BudgetStatus =
    percentage >= 100 ? "exceeded" : percentage >= 80 ? "warning" : "normal";
  return { ratio, percentage, remaining, status };
}

export interface DailyBudgetPace {
  status: BudgetStatus;
  mode: "today" | "reference";
  totalBudget: number;
  daySpent: number;
  spentBeforeToday: number;
  remainingBeforeToday: number;
  budgetExhaustedBeforeToday: boolean;
  remainingDays: number;
  daysInMonth: number;
  dailyLimit: number;
  remainingAmount: number;
  exceededAmount: number;
  usagePercentage: number;
}

export type PaceThresholdEvent =
  | { kind: "exceeded"; percentage: number; exceededAmount: number }
  | { kind: "warning"; percentage: number; remainingAmount: number }
  | null;

/**
 * 오늘 지출 vs 오늘의 권장 지출 한도(페이스 게이지) 계산:
 * - 오늘 날짜 조회 시: (월 총 예산 - 어제까지의 당월 누적 지출) ÷ 오늘 포함 남은 일수 (고정 한도)
 * - 과거·미래 날짜 조회 시: 월 총 예산 ÷ 해당 월 총 일수
 * - 소진율 구간: 0~79% 여유(normal), 80~99% 한도 임박(warning), 100% 이상 한도 초과(exceeded)
 */
export function calculateDailyBudgetPace(input: {
  totalBudget?: number;
  daySpent: number;
  monthExpenses: Pick<ExpensePin, "date" | "amount">[];
  selectedDate: string;
  todayStr: string;
}): DailyBudgetPace {
  const { totalBudget, daySpent, monthExpenses, selectedDate, todayStr } = input;
  const isToday = Boolean(selectedDate && todayStr && selectedDate === todayStr);
  const mode: "today" | "reference" = isToday ? "today" : "reference";

  if (!totalBudget || totalBudget <= 0 || !selectedDate || !todayStr) {
    return {
      status: "unset",
      mode,
      totalBudget: 0,
      daySpent,
      spentBeforeToday: 0,
      remainingBeforeToday: 0,
      budgetExhaustedBeforeToday: false,
      remainingDays: 0,
      daysInMonth: selectedDate ? getDaysInMonth(selectedDate.slice(0, 7)) : 30,
      dailyLimit: 0,
      remainingAmount: 0,
      exceededAmount: 0,
      usagePercentage: 0,
    };
  }

  const monthStr = selectedDate.slice(0, 7);
  const daysInMonth = getDaysInMonth(monthStr);

  let remainingDays = daysInMonth;
  let spentBeforeToday = 0;
  let remainingBeforeToday = totalBudget;
  let budgetExhaustedBeforeToday = false;
  let dailyLimit = 0;

  if (isToday) {
    const dayOfMonth = Number(selectedDate.slice(8, 10));
    remainingDays = Math.max(1, daysInMonth - dayOfMonth + 1);
    spentBeforeToday = monthExpenses
      .filter((e) => e.date.startsWith(monthStr) && e.date < selectedDate)
      .reduce((sum, e) => sum + e.amount, 0);
    remainingBeforeToday = totalBudget - spentBeforeToday;
    budgetExhaustedBeforeToday = remainingBeforeToday <= 0;
    dailyLimit =
      remainingBeforeToday > 0 ? Math.floor(remainingBeforeToday / remainingDays) : 0;
  } else {
    dailyLimit = Math.floor(totalBudget / daysInMonth);
  }

  if (dailyLimit <= 0) {
    const isExceeded = budgetExhaustedBeforeToday || daySpent > 0;
    return {
      status: isExceeded ? "exceeded" : "normal",
      mode,
      totalBudget,
      daySpent,
      spentBeforeToday,
      remainingBeforeToday,
      budgetExhaustedBeforeToday,
      remainingDays,
      daysInMonth,
      dailyLimit: 0,
      remainingAmount: 0,
      exceededAmount: daySpent,
      usagePercentage: isExceeded ? 100 : 0,
    };
  }

  const ratio = daySpent / dailyLimit;
  if (daySpent >= dailyLimit) {
    return {
      status: "exceeded",
      mode,
      totalBudget,
      daySpent,
      spentBeforeToday,
      remainingBeforeToday,
      budgetExhaustedBeforeToday,
      remainingDays,
      daysInMonth,
      dailyLimit,
      remainingAmount: 0,
      exceededAmount: daySpent - dailyLimit,
      usagePercentage: Math.max(100, Math.round(ratio * 100)),
    };
  }

  const usagePercentage = Math.min(99, Math.floor(ratio * 100));
  const status: BudgetStatus = usagePercentage >= 80 ? "warning" : "normal";

  return {
    status,
    mode,
    totalBudget,
    daySpent,
    spentBeforeToday,
    remainingBeforeToday,
    budgetExhaustedBeforeToday,
    remainingDays,
    daysInMonth,
    dailyLimit,
    remainingAmount: dailyLimit - daySpent,
    exceededAmount: 0,
    usagePercentage,
  };
}

/**
 * 지출 추가 전후의 페이스를 비교해 80%(warning) 또는 100%(exceeded) 구간 신규 진입을 감지합니다.
 */
export function detectDailyPaceThresholdCross(
  prev: DailyBudgetPace,
  next: DailyBudgetPace,
): PaceThresholdEvent {
  if (prev.status === "unset" || next.status === "unset") return null;

  if (prev.status !== "exceeded" && next.status === "exceeded") {
    return {
      kind: "exceeded",
      percentage: next.usagePercentage,
      exceededAmount: next.exceededAmount,
    };
  }

  if (prev.status === "normal" && next.status === "warning") {
    return {
      kind: "warning",
      percentage: next.usagePercentage,
      remainingAmount: next.remainingAmount,
    };
  }

  return null;
}

/**
 * PRD FR-07.1 일평균 지출액 공식:
 * - 조회 월 == 현재 월: 총 지출액 / 오늘 일자(경과 일수)
 * - 조회 월 < 현재 월: 총 지출액 / 해당 월의 총 일수
 * - 조회 월 > 현재 월: 0
 */
export function calculateDailyAverage(
  totalSpent: number,
  monthStr: string,
  todayStr: string,
): { average: number; divisor: number; basisText: string } {
  const currentMonth = todayStr.slice(0, 7);
  const daysInMonth = getDaysInMonth(monthStr);

  if (monthStr > currentMonth) {
    return {
      average: 0,
      divisor: 0,
      basisText: "미래 월은 일평균이 ₩0으로 표시됩니다",
    };
  }

  if (monthStr === currentMonth) {
    const elapsedDays = Math.max(1, Number(todayStr.slice(8, 10)));
    const monthNum = Number(monthStr.slice(5, 7));
    return {
      average: Math.round(totalSpent / elapsedDays),
      divisor: elapsedDays,
      basisText: `${monthNum}월 ${elapsedDays}일 기준 ${elapsedDays}일 평균`,
    };
  }

  const monthNum = Number(monthStr.slice(5, 7));
  return {
    average: Math.round(totalSpent / daysInMonth),
    divisor: daysInMonth,
    basisText: `${monthNum}월 전체 ${daysInMonth}일 평균`,
  };
}

/**
 * 특정 월의 예산이 없으면 직전 설정된 최근 월의 예산을 자동 이월(표시)합니다. (PRD FR-06.2)
 */
export function resolveEffectiveBudget(
  monthStr: string,
  allBudgets: MonthlyBudget[],
): { budget: MonthlyBudget | null; isInherited: boolean; inheritedFrom?: string } {
  const exact = allBudgets.find((b) => b.month === monthStr);
  if (exact) {
    return { budget: exact, isInherited: false };
  }
  const previous = [...allBudgets]
    .filter((b) => b.month < monthStr)
    .sort((a, b) => b.month.localeCompare(a.month))[0];
  if (previous) {
    return {
      budget: {
        ...previous,
        month: monthStr,
      },
      isInherited: true,
      inheritedFrom: previous.month,
    };
  }
  return { budget: null, isInherited: false };
}

export function formatConflictMessage(conflict: TimeInterval): string {
  const title = conflict.title ? `"${conflict.title}"` : "기존 일과";
  return `${title} (${formatMinutes(conflict.startMinute)}–${formatMinutes(conflict.endMinute)})와 시간이 겹칩니다.`;
}

export function validateTemplateSlots(slots: TemplateRoutineSlot[]): string | null {
  const sorted = [...slots].sort((a, b) => a.startMinute - b.startMinute);
  for (let i = 0; i < sorted.length; i++) {
    const curr = sorted[i];
    if (curr.endMinute <= curr.startMinute) {
      return `"${curr.title}"의 종료 시각은 시작 시각보다 늦어야 합니다.`;
    }
    if (i > 0 && sorted[i - 1].endMinute > curr.startMinute) {
      return `"${sorted[i - 1].title}"와 "${curr.title}"의 시간이 겹칩니다.`;
    }
  }
  return null;
}

export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 10)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
