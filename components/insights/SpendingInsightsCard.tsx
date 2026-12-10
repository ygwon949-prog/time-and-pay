"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  Coins,
  Layers,
  PieChart,
  Smile,
  Sparkles,
} from "lucide-react";
import { ActivityIcon } from "@/components/ui/ActivityIcon";
import { Card } from "@/components/ui/Card";
import { formatMonthDisplay } from "@/lib/date";
import type { InsightKind, InsightTone, SpendingInsight } from "@/lib/insights";
import { cn } from "@/lib/utils";

interface SpendingInsightsCardProps {
  month: string;
  insights: SpendingInsight[];
  expenseCount: number;
  variant?: "full" | "compact";
  showMonthlyLink?: boolean;
  className?: string;
}

const TONE_ICON_STYLES: Record<InsightTone, string> = {
  accent:
    "bg-blue-50 text-[var(--accent-primary)] dark:bg-blue-950/60 dark:text-blue-400",
  pin: "bg-[var(--pin-bg)] text-[var(--pin-text)]",
  warn: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
  positive:
    "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
  neutral:
    "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-default)]",
};

const TONE_HIGHLIGHT_STYLES: Record<InsightTone, string> = {
  accent: "text-[var(--accent-primary)]",
  pin: "text-[var(--pin-text)]",
  warn: "text-amber-600 dark:text-amber-400",
  positive: "text-emerald-600 dark:text-emerald-400",
  neutral: "text-[var(--text-primary)]",
};

function InsightLeadingIcon({
  kind,
  insight,
  className,
}: {
  kind: InsightKind;
  insight: SpendingInsight;
  className?: string;
}) {
  if (kind === "activity-share" && insight.activityType) {
    return <ActivityIcon type={insight.activityType} className={className} />;
  }
  switch (kind) {
    case "activity-share":
      return <Layers className={className} />;
    case "mood-spend":
      return <Smile className={className} />;
    case "weekend-vs-weekday":
      return <CalendarDays className={className} />;
    case "time-of-day":
      return <Clock className={className} />;
    case "top-category":
      return <PieChart className={className} />;
    case "small-frequent":
      return <Coins className={className} />;
  }
}

export function SpendingInsightsCard({
  month,
  insights,
  expenseCount,
  variant = "full",
  showMonthlyLink = false,
  className,
}: SpendingInsightsCardProps) {
  const isCompact = variant === "compact";
  const monthLabel = month ? formatMonthDisplay(month) : "";

  return (
    <Card className={cn(isCompact ? "p-4" : "p-5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[var(--accent-primary)] dark:bg-blue-950/60">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2
                className={cn(
                  "font-semibold text-[var(--text-primary)]",
                  isCompact ? "text-sm" : "text-base",
                )}
              >
                나의 소비 패턴 진단
              </h2>
              {monthLabel && expenseCount > 0 ? (
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                  {monthLabel} · {expenseCount}건 기준
                </span>
              ) : null}
            </div>
            {!isCompact ? (
              <p className="text-xs text-[var(--text-muted)]">
                일과·기분·요일·시간대 기록을 바탕으로 소비 맥락을 자동 요약했어요
              </p>
            ) : null}
          </div>
        </div>

        {showMonthlyLink && month ? (
          <Link
            href={`/monthly?month=${month}`}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--accent-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
          >
            월간 통계
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>

      {insights.length === 0 ? (
        <div
          className={cn(
            "mt-3 rounded-xl border border-dashed border-[var(--border-dashed)] text-center text-xs text-[var(--text-muted)]",
            isCompact ? "px-3 py-4" : "px-4 py-6",
          )}
        >
          {monthLabel
            ? `${monthLabel} 지출과 일과·회고를 기록하면 소비 패턴 진단이 자동으로 표시됩니다.`
            : "지출과 일과를 기록하면 소비 패턴 진단이 자동으로 표시됩니다."}
        </div>
      ) : (
        <ul
          className={cn(
            "mt-3.5",
            isCompact
              ? "space-y-2"
              : "grid grid-cols-1 gap-2.5 md:grid-cols-2",
          )}
        >
          {insights.map((insight) => (
            <li
              key={insight.id}
              className={cn(
                "flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)]",
                isCompact ? "px-3 py-2.5" : "px-3.5 py-3",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex shrink-0 items-center justify-center rounded-lg",
                  isCompact ? "h-6 w-6" : "h-7 w-7",
                  TONE_ICON_STYLES[insight.tone],
                )}
              >
                <InsightLeadingIcon
                  kind={insight.kind}
                  insight={insight}
                  className={isCompact ? "h-3.5 w-3.5" : "h-4 w-4"}
                />
              </span>

              <div className="min-w-0 flex-1">
                {!isCompact ? (
                  <span className="mb-0.5 inline-block text-[11px] font-semibold text-[var(--text-muted)]">
                    {insight.badge}
                  </span>
                ) : null}
                <p
                  className={cn(
                    "leading-relaxed text-[var(--text-primary)]",
                    isCompact ? "text-xs" : "text-sm",
                  )}
                >
                  {insight.segments.map((seg, idx) =>
                    seg.highlight ? (
                      <strong
                        key={idx}
                        className={cn(
                          "font-semibold",
                          seg.tabular && "tabular-nums",
                          TONE_HIGHLIGHT_STYLES[insight.tone],
                        )}
                      >
                        {seg.text}
                      </strong>
                    ) : (
                      <span key={idx}>{seg.text}</span>
                    ),
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
