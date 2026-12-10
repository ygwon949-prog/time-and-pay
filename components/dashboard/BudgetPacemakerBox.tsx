"use client";

import Link from "next/link";
import { ChevronRight, Gauge } from "lucide-react";
import type { DailyBudgetPace } from "@/lib/domain";
import { cn, formatCurrency } from "@/lib/utils";

interface BudgetPacemakerBoxProps {
  month: string;
  pace: DailyBudgetPace;
  isInheritedBudget?: boolean;
}

export function BudgetPacemakerBox({
  month,
  pace,
  isInheritedBudget = false,
}: BudgetPacemakerBoxProps) {
  const budgetHref = month ? `/budgets?month=${month}` : "/budgets";

  if (pace.status === "unset") {
    return (
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--border-dashed)] bg-[var(--bg-subtle)]/60 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-card)] text-[var(--text-muted)]">
            <Gauge className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {pace.mode === "today" ? "오늘 지출 페이스" : "당일 지출 페이스"}
            </p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">
              월 예산을 설정하면 일일 권장 한도를 추적할 수 있어요
            </p>
          </div>
        </div>
        <Link
          href={budgetHref}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
        >
          예산 설정
          <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    );
  }

  const isExceeded = pace.status === "exceeded";
  const isWarning = pace.status === "warning";

  const statusLabel = isExceeded ? "한도 초과" : isWarning ? "한도 임박" : "여유";

  const containerClass = isExceeded
    ? "border-red-300/90 bg-red-50/50 dark:border-red-500/60 dark:bg-red-950/25"
    : isWarning
      ? "border-amber-400/90 bg-amber-50/60 ring-1 ring-amber-400/25 dark:border-amber-500/70 dark:bg-amber-950/25 dark:ring-amber-500/20"
      : "border-[var(--border-default)] bg-[var(--bg-subtle)]/70";

  const badgeClass = isExceeded
    ? "bg-red-100/90 text-red-700 dark:bg-red-950/70 dark:text-red-300"
    : isWarning
      ? "bg-amber-100/90 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
      : "bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300";

  const iconClass = isExceeded
    ? "text-[#EF4444]"
    : isWarning
      ? "text-[#F59E0B]"
      : "text-[#10B981]";

  const percentClass = isExceeded
    ? "text-[#EF4444]"
    : isWarning
      ? "text-[#D97706] dark:text-[#FBBF24]"
      : "text-[#059669] dark:text-[#34D399]";

  const progressColor = isExceeded
    ? "var(--status-danger)"
    : isWarning
      ? "var(--status-warn)"
      : "var(--status-ok)";

  const formulaTooltip =
    pace.mode === "today"
      ? `오늘 권장 한도: (${formatCurrency(pace.totalBudget)} - 전일까지 ${formatCurrency(pace.spentBeforeToday)}) ÷ 남은 ${pace.remainingDays}일 = ${formatCurrency(pace.dailyLimit)}${isInheritedBudget ? " · 직전 월 이월 예산" : ""}`
      : `일평균 기준 한도: ${formatCurrency(pace.totalBudget)} ÷ ${pace.daysInMonth}일 = ${formatCurrency(pace.dailyLimit)}${isInheritedBudget ? " · 직전 월 이월 예산" : ""}`;

  const basisLabel =
    pace.mode === "today"
      ? pace.budgetExhaustedBeforeToday
        ? `전일까지 월 예산 ${formatCurrency(Math.abs(pace.remainingBeforeToday))} 초과`
        : `오늘 권장 한도 · 남은 ${pace.remainingDays}일 기준`
      : `월 예산 ÷ ${pace.daysInMonth}일 기준`;

  const deltaLabel = isExceeded
    ? pace.exceededAmount > 0
      ? `+${formatCurrency(pace.exceededAmount)} 초과`
      : pace.budgetExhaustedBeforeToday
        ? "월 예산 초과"
        : "한도 100% 도달"
    : `${formatCurrency(pace.remainingAmount)} 남음`;

  const deltaClass = isExceeded
    ? "font-bold text-[#EF4444]"
    : isWarning
      ? "font-semibold text-amber-700 dark:text-amber-300"
      : "font-medium text-[var(--text-secondary)]";

  return (
    <div
      className={cn(
        "mt-2.5 rounded-xl border p-3 transition-colors",
        containerClass,
      )}
      title={formulaTooltip}
    >
      {/* Top row: Label + Status Badge + Usage % */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Gauge className={cn("h-3.5 w-3.5 shrink-0", iconClass)} />
          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
            {pace.mode === "today" ? "오늘 지출 vs 권장 한도" : "당일 지출 vs 기준 한도"}
          </span>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
              badgeClass,
            )}
          >
            {statusLabel}
          </span>
        </div>
        <span className={cn("shrink-0 text-xs font-bold tabular-nums", percentClass)}>
          {pace.usagePercentage}%
        </span>
      </div>

      {/* Middle row: Spent / Limit + Remaining or Exceeded highlight */}
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <p className="text-sm font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-[15px]">
          <span className={cn(isExceeded && "text-[#EF4444]")}>
            {formatCurrency(pace.daySpent)}
          </span>
          <span className="mx-1 font-normal text-[var(--text-muted)]">/</span>
          <span className="font-semibold text-[var(--text-secondary)]">
            {formatCurrency(pace.dailyLimit)}
          </span>
        </p>
        <span className={cn("text-xs tabular-nums", deltaClass)}>
          {deltaLabel}
        </span>
      </div>

      {/* Progress Bar */}
      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]/90 ring-1 ring-inset ring-black/5 dark:ring-white/5"
        role="progressbar"
        aria-label={pace.mode === "today" ? "오늘 권장 지출 한도 소진율" : "당일 기준 지출 한도 소진율"}
        aria-valuenow={pace.usagePercentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.min(100, pace.usagePercentage)}%`,
            backgroundColor: progressColor,
          }}
        />
      </div>

      {/* Footer row: Calculation basis + Budget settings link */}
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums text-[var(--text-secondary)]">
        <span className="truncate">{basisLabel}</span>
        <Link
          href={budgetHref}
          className="inline-flex shrink-0 items-center gap-0.5 font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--accent-primary)]"
        >
          <span>{isInheritedBudget ? "이월 예산" : "예산 관리"}</span>
          <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
