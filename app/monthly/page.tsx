"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, Info, MessageSquareText, Wallet } from "lucide-react";
import {
  ACTIVITY_TYPES,
  ALL_ACTIVITY_LIST,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LIST,
} from "@/constants/categories";
import { AppShell } from "@/components/layout/AppShell";
import { SpendingInsightsCard } from "@/components/insights/SpendingInsightsCard";
import { HourlySpendingChart } from "@/components/monthly/HourlySpendingChart";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  addMonths,
  formatMonthDisplay,
  getDaysInMonth,
  isValidYM,
  pad2,
} from "@/lib/date";
import {
  calculateDailyAverage,
  getBudgetUsage,
  resolveEffectiveBudget,
} from "@/lib/domain";
import { generateSpendingInsights } from "@/lib/insights";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  ActivityType,
  DailyReflection,
  ExpenseCategory,
  ExpensePin,
  MonthlyBudget,
} from "@/types";

function MonthlyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { repository, today, dataVersion } = useAppSession();

  const queryMonth = searchParams.get("month");
  const selectedMonth = isValidYM(queryMonth) ? queryMonth : today.slice(0, 7);

  const [expenses, setExpenses] = useState<ExpensePin[]>([]);
  const [prevExpenses, setPrevExpenses] = useState<ExpensePin[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);

  const [barMode, setBarMode] = useState<"total" | "stacked">("stacked");
  const [donutMode, setDonutMode] = useState<"activity" | "category">("activity");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  useEffect(() => {
    if (!repository || !selectedMonth) return;
    let cancelled = false;
    const prevMonth = addMonths(selectedMonth, -1);
    Promise.all([
      repository.getExpensesByMonth(selectedMonth),
      repository.getExpensesByMonth(prevMonth),
      repository.getBudgets(),
      repository.getReflectionsByMonth(selectedMonth),
    ]).then(([ex, prevEx, allBudgets, monthRefs]) => {
      if (cancelled) return;
      setExpenses(ex);
      setPrevExpenses(prevEx);
      setBudgets(allBudgets);
      setReflections(monthRefs);
    });
    return () => {
      cancelled = true;
    };
  }, [repository, selectedMonth, dataVersion]);

  const handleMonthChange = useCallback(
    (nextMonth: string) => {
      setHoveredDay(null);
      router.replace(`/monthly?month=${nextMonth}`, { scroll: false });
    },
    [router],
  );

  const daysInMonth = selectedMonth ? getDaysInMonth(selectedMonth) : 30;
  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses],
  );

  // Compare with previous month (same elapsed days if current month, else full previous month)
  const prevComparison = useMemo(() => {
    const isCurrentMonth = selectedMonth === today.slice(0, 7);
    const cutoffDay = isCurrentMonth ? Number(today.slice(8, 10)) : 31;
    const prevTotal = prevExpenses
      .filter((e) => Number(e.date.slice(8, 10)) <= cutoffDay)
      .reduce((sum, e) => sum + e.amount, 0);

    const diff = totalSpent - prevTotal;
    const pct = prevTotal > 0 ? Math.round((diff / prevTotal) * 100) : null;
    return { prevTotal, diff, pct, isCurrentMonth };
  }, [prevExpenses, totalSpent, selectedMonth, today]);

  const { budget: effectiveBudget, isInherited } = useMemo(
    () => resolveEffectiveBudget(selectedMonth, budgets),
    [selectedMonth, budgets],
  );

  const totalBudgetUsage = useMemo(
    () => getBudgetUsage(totalSpent, effectiveBudget?.totalBudget),
    [totalSpent, effectiveBudget],
  );

  const dailyAverage = useMemo(
    () => calculateDailyAverage(totalSpent, selectedMonth, today || "2026-12-10"),
    [totalSpent, selectedMonth, today],
  );

  const reflectionMap = useMemo(
    () => new Map(reflections.map((r) => [r.date, r])),
    [reflections],
  );

  const spendingInsights = useMemo(
    () =>
      generateSpendingInsights({
        month: selectedMonth,
        today,
        expenses,
        reflections,
        maxItems: 4,
      }),
    [selectedMonth, today, expenses, reflections],
  );

  // Daily chart data (1..daysInMonth)
  const dailySeries = useMemo(() => {
    const days = Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const date = `${selectedMonth}-${pad2(day)}`;
      return {
        day,
        date,
        total: 0,
        byActivity: {} as Partial<Record<ActivityType, number>>,
        topActivity: null as ActivityType | null,
        reflection: reflectionMap.get(date) ?? null,
      };
    });

    for (const exp of expenses) {
      const dayNum = Number(exp.date.slice(8, 10));
      const slot = days[dayNum - 1];
      if (!slot) continue;
      slot.total += exp.amount;
      slot.byActivity[exp.linkedActivityType] =
        (slot.byActivity[exp.linkedActivityType] ?? 0) + exp.amount;
    }

    for (const slot of days) {
      let maxAmt = 0;
      let top: ActivityType | null = null;
      for (const [act, amt] of Object.entries(slot.byActivity)) {
        if ((amt ?? 0) > maxAmt) {
          maxAmt = amt ?? 0;
          top = act as ActivityType;
        }
      }
      slot.topActivity = top;
    }

    const maxDayTotal = Math.max(10000, ...days.map((d) => d.total), dailyAverage.average * 1.2);
    return { days, maxDayTotal };
  }, [daysInMonth, selectedMonth, expenses, reflectionMap, dailyAverage.average]);

  // Donut breakdown data (Activity vs ExpenseCategory)
  const donutItems = useMemo(() => {
    if (donutMode === "activity") {
      const totals = new Map<ActivityType, { amount: number; count: number }>();
      for (const e of expenses) {
        const prev = totals.get(e.linkedActivityType) ?? { amount: 0, count: 0 };
        totals.set(e.linkedActivityType, {
          amount: prev.amount + e.amount,
          count: prev.count + 1,
        });
      }
      return Array.from(totals.entries())
        .map(([code, val]) => ({
          code,
          label: ACTIVITY_TYPES[code].label,
          color: ACTIVITY_TYPES[code].chartColor,
          amount: val.amount,
          count: val.count,
          pct: totalSpent > 0 ? Math.round((val.amount / totalSpent) * 100) : 0,
        }))
        .sort((a, b) => b.amount - a.amount);
    }

    const totals = new Map<ExpenseCategory, { amount: number; count: number }>();
    for (const e of expenses) {
      const prev = totals.get(e.expenseCategory) ?? { amount: 0, count: 0 };
      totals.set(e.expenseCategory, {
        amount: prev.amount + e.amount,
        count: prev.count + 1,
      });
    }
    return Array.from(totals.entries())
      .map(([code, val]) => ({
        code,
        label: EXPENSE_CATEGORIES[code].label,
        color: EXPENSE_CATEGORIES[code].chartColor,
        amount: val.amount,
        count: val.count,
        pct: totalSpent > 0 ? Math.round((val.amount / totalSpent) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [donutMode, expenses, totalSpent]);

  // Category spend map for bottom budget progress table
  const categorySpendMap = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of expenses) {
      map.set(e.expenseCategory, (map.get(e.expenseCategory) ?? 0) + e.amount);
    }
    return map;
  }, [expenses]);

  const activeHoverSlot = hoveredDay ? dailySeries.days[hoveredDay - 1] : null;
  const avgLineBottomPct = Math.min(
    96,
    (dailyAverage.average / dailySeries.maxDayTotal) * 100,
  );

  // Donut SVG geometry
  const donutRadius = 50;
  const donutCirc = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    return donutItems.reduce<
      Array<(typeof donutItems)[number] & { dash: number; offset: number }>
    >((acc, item) => {
      const fraction = totalSpent > 0 ? item.amount / totalSpent : 0;
      const dash = fraction * donutCirc;
      const prev = acc[acc.length - 1];
      const offset = prev ? prev.offset + prev.dash : 0;
      acc.push({ ...item, dash, offset });
      return acc;
    }, []);
  }, [donutItems, totalSpent, donutCirc]);

  return (
    <AppShell
      dateNav={
        selectedMonth
          ? {
              mode: "month",
              value: selectedMonth,
              onChange: handleMonthChange,
            }
          : undefined
      }
    >
      <div className="space-y-4 lg:space-y-5">
        {/* Top Row: Automatic Spending Context Insights */}
        <SpendingInsightsCard
          month={selectedMonth}
          insights={spendingInsights}
          expenseCount={expenses.length}
          variant="full"
        />

        {/* Row 1: 3-Column KPI Bento Cards (DESIGN.md 4.4) */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3 lg:gap-5">
          {/* Card 1: Total Spent */}
          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {formatMonthDisplay(selectedMonth)} 총 지출액
              </p>
              <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                {expenses.length}건
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {formatCurrency(totalSpent)}
            </p>
            <div className="mt-2.5 flex items-center gap-1.5 text-xs">
              {prevComparison.pct !== null ? (
                <>
                  <span
                    className={cn(
                      "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold tabular-nums",
                      prevComparison.diff > 0
                        ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                        : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
                    )}
                  >
                    {prevComparison.diff > 0 ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}
                    {Math.abs(prevComparison.pct)}%
                  </span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    전월 {prevComparison.isCurrentMonth ? "동기간" : "전체"} 대비{" "}
                    {prevComparison.diff >= 0 ? "+" : "-"}
                    {formatCurrency(Math.abs(prevComparison.diff))}
                  </span>
                </>
              ) : (
                <span className="text-[var(--text-muted)]">전월 비교 데이터 없음</span>
              )}
            </div>
          </Card>

          {/* Card 2: Remaining Budget */}
          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                목표 예산 대비 잔여 금액
              </p>
              {totalBudgetUsage.status !== "unset" ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                    totalBudgetUsage.status === "exceeded"
                      ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                      : totalBudgetUsage.status === "warning"
                        ? "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
                        : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
                  )}
                >
                  {totalBudgetUsage.percentage}% 소진
                </span>
              ) : null}
            </div>

            {totalBudgetUsage.status === "unset" ? (
              <div className="mt-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-2xl font-bold tracking-tight text-[var(--text-muted)]">
                    미설정
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    월 목표 예산을 설정해 보세요
                  </p>
                </div>
                <Link href={`/budgets?month=${selectedMonth}`}>
                  <Button size="sm">
                    <Wallet className="h-3.5 w-3.5" />
                    예산 설정하기
                  </Button>
                </Link>
              </div>
            ) : (
              <>
                <p
                  className={cn(
                    "mt-2 text-2xl font-bold tracking-tight tabular-nums",
                    totalBudgetUsage.status === "exceeded"
                      ? "text-[#EF4444]"
                      : "text-[var(--text-primary)]",
                  )}
                >
                  {totalBudgetUsage.remaining < 0
                    ? `-${formatCurrency(Math.abs(totalBudgetUsage.remaining))}`
                    : formatCurrency(totalBudgetUsage.remaining)}
                </p>
                <div className="mt-2.5 space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, totalBudgetUsage.percentage)}%`,
                        backgroundColor:
                          totalBudgetUsage.status === "exceeded"
                            ? "var(--status-danger)"
                            : totalBudgetUsage.status === "warning"
                              ? "var(--status-warn)"
                              : "var(--status-ok)",
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
                    <span>
                      목표 {formatCurrency(effectiveBudget?.totalBudget ?? 0)}
                      {isInherited ? " (이월)" : ""}
                    </span>
                    <Link
                      href={`/budgets?month=${selectedMonth}`}
                      className="font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      예산 수정
                    </Link>
                  </div>
                </div>
              </>
            )}
          </Card>

          {/* Card 3: Daily Average */}
          <Card className="flex flex-col justify-between p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                일평균 지출액
              </p>
              <span
                title={dailyAverage.basisText}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-muted)]"
              >
                <Info className="h-3 w-3" />
                산출 기준
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {formatCurrency(dailyAverage.average)}
            </p>
            <p className="mt-2.5 text-xs text-[var(--text-muted)]">
              {dailyAverage.basisText}
            </p>
          </Card>
        </div>

        {/* Row 2: 2-Column Charts Bento (DESIGN.md 4.4: 60% / 40%) */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-5">
          {/* Chart 1: 1~31 Daily Bar / Stacked Bar (7 cols) */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  일별 지출 추이 (1일–{daysInMonth}일)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  막대를 클릭하면 해당 날짜의 24시간 타임라인으로 이동합니다
                </p>
              </div>
              <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setBarMode("total")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                    barMode === "total"
                      ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  총액 막대
                </button>
                <button
                  type="button"
                  onClick={() => setBarMode("stacked")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                    barMode === "stacked"
                      ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  활동별 누적
                </button>
              </div>
            </div>

            {/* Hover Details Bar */}
            <div className="mb-3 flex min-h-9 flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs">
              {activeHoverSlot ? (
                <>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                      {activeHoverSlot.date}
                    </span>
                    <span className="font-bold tabular-nums text-[var(--accent-primary)]">
                      {formatCurrency(activeHoverSlot.total)}
                    </span>
                    {activeHoverSlot.topActivity ? (
                      <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                        상위 활동: {ACTIVITY_TYPES[activeHoverSlot.topActivity].label}
                      </span>
                    ) : null}
                  </div>
                  {activeHoverSlot.reflection ? (
                    <span className="flex max-w-[260px] items-center gap-1 truncate text-[11px] text-[var(--text-secondary)]">
                      <MessageSquareText className="h-3 w-3 shrink-0 text-[var(--pin-dot)]" />
                      <span className="truncate">{activeHoverSlot.reflection.content}</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-[var(--text-muted)]">
                      클릭하여 타임라인 보기 →
                    </span>
                  )}
                </>
              ) : (
                <div className="flex w-full items-center justify-between text-[var(--text-muted)]">
                  <span>점선 기준: 일평균 {formatCurrency(dailyAverage.average)}</span>
                  <span className="hidden sm:inline">주황색 점: 한 줄 회고 작성일</span>
                </div>
              )}
            </div>

            {/* Bars Canvas */}
            <div className="overflow-x-auto pb-1">
              <div className="relative flex h-52 min-w-[540px] items-end gap-1 pt-4">
                {/* Daily Average Dashed Line */}
                {dailyAverage.average > 0 ? (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--text-muted)] opacity-70"
                    style={{ bottom: `calc(22px + ${avgLineBottomPct * 0.85}%)` }}
                  />
                ) : null}

                {dailySeries.days.map((slot) => {
                  const totalPct =
                    slot.total > 0
                      ? Math.max(4, Math.round((slot.total / dailySeries.maxDayTotal) * 100))
                      : 0;
                  const isTodayBar = slot.date === today;
                  const isHovered = hoveredDay === slot.day;

                  return (
                    <button
                      key={slot.date}
                      type="button"
                      onMouseEnter={() => setHoveredDay(slot.day)}
                      onFocus={() => setHoveredDay(slot.day)}
                      onClick={() => router.push(`/dashboard?date=${slot.date}`)}
                      aria-label={`${slot.date} ${formatCurrency(slot.total)} 타임라인 보기`}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1 cursor-pointer focus:outline-none"
                    >
                      <div className="flex h-[170px] w-full flex-col justify-end">
                        {slot.total === 0 ? (
                          <div className="mx-auto h-1 w-full max-w-[14px] rounded-full bg-[var(--bg-subtle)]" />
                        ) : barMode === "total" ? (
                          <div
                            className={cn(
                              "mx-auto w-full max-w-[16px] rounded-t-md transition-all",
                              isHovered ? "opacity-100 scale-x-110" : "opacity-85",
                            )}
                            style={{
                              height: `${totalPct}%`,
                              backgroundColor: isTodayBar
                                ? "var(--pin-dot)"
                                : "var(--accent-primary)",
                            }}
                          />
                        ) : (
                          <div
                            className={cn(
                              "mx-auto flex w-full max-w-[16px] flex-col-reverse overflow-hidden rounded-t-md transition-all",
                              isHovered ? "opacity-100 scale-x-110" : "opacity-90",
                            )}
                            style={{ height: `${totalPct}%` }}
                          >
                            {ALL_ACTIVITY_LIST.map((act) => {
                              const part = slot.byActivity[act] ?? 0;
                              if (part <= 0) return null;
                              const partPct = (part / slot.total) * 100;
                              return (
                                <div
                                  key={act}
                                  style={{
                                    height: `${partPct}%`,
                                    backgroundColor: ACTIVITY_TYPES[act].chartColor,
                                  }}
                                />
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-center">
                        <span
                          className={cn(
                            "text-[10px] tabular-nums",
                            isTodayBar
                              ? "font-bold text-[var(--accent-primary)]"
                              : isHovered
                                ? "font-semibold text-[var(--text-primary)]"
                                : "text-[var(--text-muted)]",
                          )}
                        >
                          {slot.day}
                        </span>
                        <span
                          className={cn(
                            "mt-0.5 h-1 w-1 rounded-full",
                            slot.reflection ? "bg-[var(--pin-dot)]" : "bg-transparent",
                          )}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Chart 2: Donut Breakdown (5 cols) */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                소비 비중 분석
              </h2>
              <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setDonutMode("activity")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                    donutMode === "activity"
                      ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  활동 유형별
                </button>
                <button
                  type="button"
                  onClick={() => setDonutMode("category")}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                    donutMode === "category"
                      ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  지출 카테고리별
                </button>
              </div>
            </div>

            {donutItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-dashed)] py-12 text-center text-xs text-[var(--text-muted)]">
                <p>선택한 월에 지출 기록이 없습니다.</p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-between gap-4 sm:flex-row lg:flex-col xl:flex-row">
                <div className="relative h-40 w-40 shrink-0">
                  <svg viewBox="0 0 140 140" className="h-full w-full">
                    <circle
                      cx="70"
                      cy="70"
                      r={donutRadius}
                      fill="none"
                      stroke="var(--bg-subtle)"
                      strokeWidth="18"
                    />
                    {donutSegments.map((seg) => (
                      <circle
                        key={seg.code}
                        cx="70"
                        cy="70"
                        r={donutRadius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="18"
                        strokeDasharray={`${seg.dash} ${donutCirc - seg.dash}`}
                        strokeDashoffset={-seg.offset}
                        transform="rotate(-90 70 70)"
                      />
                    ))}
                  </svg>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[11px] text-[var(--text-muted)]">총 지출</span>
                    <span className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                      {formatCurrency(totalSpent)}
                    </span>
                  </div>
                </div>

                <div className="w-full flex-1 space-y-2">
                  {donutItems.slice(0, 6).map((item) => (
                    <div
                      key={item.code}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {item.label}
                        </span>
                        <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                          {item.count}건
                        </span>
                      </div>
                      <div className="shrink-0 tabular-nums">
                        <span className="font-semibold text-[var(--text-primary)]">
                          {formatCurrency(item.amount)}
                        </span>
                        <span className="ml-1.5 text-[var(--text-muted)]">
                          {item.pct}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Row 3: 24-Hour Spending Concentration Distribution Chart (00시~24시) */}
        <HourlySpendingChart
          key={selectedMonth}
          expenses={expenses}
          totalSpent={totalSpent}
        />

        {/* Row 4: Category Budget Progress Bento Card (DESIGN.md 4.4) */}
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                카테고리별 세부 예산 현황
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                정상(0–79%) · 주의(80–99%) · 초과(100% 이상)
              </p>
            </div>
            <Link href={`/budgets?month=${selectedMonth}`}>
              <Button variant="outline" size="sm">
                세부 예산 설정
              </Button>
            </Link>
          </div>

          <div className="divide-y divide-[var(--border-default)]">
            {EXPENSE_CATEGORY_LIST.map((cat) => {
              const meta = EXPENSE_CATEGORIES[cat];
              const spent = categorySpendMap.get(cat) ?? 0;
              const limit = effectiveBudget?.categoryBudgets[cat];
              const usage = getBudgetUsage(spent, limit);

              return (
                <div
                  key={cat}
                  className="grid grid-cols-1 items-center gap-2 py-3 sm:grid-cols-12 sm:gap-4"
                >
                  <div className="flex items-center gap-2 sm:col-span-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                      <ExpenseCategoryIcon category={cat} className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {meta.label}
                    </span>
                  </div>

                  <div className="sm:col-span-5">
                    {usage.status === "unset" ? (
                      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        <div className="h-2 flex-1 rounded-full bg-[var(--bg-subtle)]" />
                        <span>예산 미설정</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${Math.min(100, usage.percentage)}%`,
                              backgroundColor:
                                usage.status === "exceeded"
                                  ? "var(--status-danger)"
                                  : usage.status === "warning"
                                    ? "var(--status-warn)"
                                    : "var(--status-ok)",
                            }}
                          />
                        </div>
                        <span
                          className={cn(
                            "w-12 text-right text-xs font-semibold tabular-nums",
                            usage.status === "exceeded"
                              ? "text-[#EF4444]"
                              : usage.status === "warning"
                                ? "text-[#F59E0B]"
                                : "text-[#10B981]",
                          )}
                        >
                          {usage.percentage}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs tabular-nums sm:col-span-4 sm:justify-end sm:gap-4">
                    <span className="text-[var(--text-secondary)]">
                      <strong className="text-[var(--text-primary)]">
                        {formatCurrency(spent)}
                      </strong>
                      {limit ? ` / ${formatCurrency(limit)}` : ""}
                    </span>
                    {usage.status !== "unset" ? (
                      <span
                        className={cn(
                          "min-w-[84px] text-right font-semibold",
                          usage.status === "exceeded"
                            ? "text-[#EF4444]"
                            : usage.status === "warning"
                              ? "text-[#F59E0B]"
                              : "text-[var(--text-secondary)]",
                        )}
                      >
                        {usage.remaining < 0
                          ? `-${formatCurrency(Math.abs(usage.remaining))}`
                          : `잔여 ${formatCurrency(usage.remaining)}`}
                      </span>
                    ) : (
                      <span className="min-w-[84px] text-right text-[var(--text-muted)]">
                        —
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

export default function MonthlyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] p-6">
          <div className="mx-auto max-w-[1360px] animate-pulse space-y-5">
            <div className="h-16 rounded-2xl bg-[var(--bg-card)]" />
            <div className="grid grid-cols-3 gap-5">
              <div className="h-32 rounded-2xl bg-[var(--bg-card)]" />
              <div className="h-32 rounded-2xl bg-[var(--bg-card)]" />
              <div className="h-32 rounded-2xl bg-[var(--bg-card)]" />
            </div>
          </div>
        </div>
      }
    >
      <MonthlyContent />
    </Suspense>
  );
}
