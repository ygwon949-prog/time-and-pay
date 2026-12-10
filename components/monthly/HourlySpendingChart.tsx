"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  X,
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  ALL_ACTIVITY_LIST,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LIST,
} from "@/constants/categories";
import { Card } from "@/components/ui/Card";
import { formatMinutes, pad2 } from "@/lib/date";
import { cn, formatCurrency } from "@/lib/utils";
import type { ActivityType, ExpenseCategory, ExpensePin } from "@/types";

export type HourlyChartMode = "concentration" | "activity" | "category";
export type TimeZoneId = "dawn" | "morning" | "afternoon" | "evening";

interface TimeZoneMeta {
  id: TimeZoneId;
  label: string;
  range: string;
  startHour: number;
  endHour: number; // exclusive (e.g. 0..6 -> hours 0,1,2,3,4,5)
}

const TIME_ZONES: TimeZoneMeta[] = [
  { id: "dawn", label: "새벽", range: "00–06시", startHour: 0, endHour: 6 },
  { id: "morning", label: "오전", range: "06–12시", startHour: 6, endHour: 12 },
  { id: "afternoon", label: "오후", range: "12–18시", startHour: 12, endHour: 18 },
  { id: "evening", label: "저녁·밤", range: "18–24시", startHour: 18, endHour: 24 },
];

function ZoneIcon({ id, className }: { id: TimeZoneId; className?: string }) {
  switch (id) {
    case "dawn":
      return <Moon className={className} />;
    case "morning":
      return <Sunrise className={className} />;
    case "afternoon":
      return <Sun className={className} />;
    case "evening":
      return <Sunset className={className} />;
  }
}

export interface HourlySlot {
  hour: number;
  rangeLabel: string;
  total: number;
  count: number;
  sharePct: number;
  byActivity: Partial<Record<ActivityType, number>>;
  byCategory: Partial<Record<ExpenseCategory, number>>;
  topActivity: ActivityType | null;
  topCategory: ExpenseCategory | null;
  expenses: ExpensePin[];
}

interface HourlySpendingChartProps {
  expenses: ExpensePin[];
  totalSpent: number;
}

export function HourlySpendingChart({
  expenses,
  totalSpent,
}: HourlySpendingChartProps) {
  const [chartMode, setChartMode] = useState<HourlyChartMode>("concentration");
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [hoveredZone, setHoveredZone] = useState<TimeZoneId | null>(null);
  const [pinnedZone, setPinnedZone] = useState<TimeZoneId | null>(null);
  const activeZone = hoveredZone ?? pinnedZone;

  const hourlyData = useMemo(() => {
    const slots: HourlySlot[] = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      rangeLabel: `${pad2(hour)}:00–${pad2(hour + 1)}:00`,
      total: 0,
      count: 0,
      sharePct: 0,
      byActivity: {},
      byCategory: {},
      topActivity: null,
      topCategory: null,
      expenses: [],
    }));

    for (const exp of expenses) {
      const hour = Math.max(0, Math.min(23, Math.floor(exp.minute / 60)));
      const slot = slots[hour];
      slot.total += exp.amount;
      slot.count += 1;
      slot.byActivity[exp.linkedActivityType] =
        (slot.byActivity[exp.linkedActivityType] ?? 0) + exp.amount;
      slot.byCategory[exp.expenseCategory] =
        (slot.byCategory[exp.expenseCategory] ?? 0) + exp.amount;
      slot.expenses.push(exp);
    }

    let peakSlot: HourlySlot | null = null;
    for (const slot of slots) {
      slot.sharePct =
        totalSpent > 0 ? Math.round((slot.total / totalSpent) * 100) : 0;

      let maxActAmt = 0;
      let topAct: ActivityType | null = null;
      for (const [act, amt] of Object.entries(slot.byActivity)) {
        if ((amt ?? 0) > maxActAmt) {
          maxActAmt = amt ?? 0;
          topAct = act as ActivityType;
        }
      }
      slot.topActivity = topAct;

      let maxCatAmt = 0;
      let topCat: ExpenseCategory | null = null;
      for (const [cat, amt] of Object.entries(slot.byCategory)) {
        if ((amt ?? 0) > maxCatAmt) {
          maxCatAmt = amt ?? 0;
          topCat = cat as ExpenseCategory;
        }
      }
      slot.topCategory = topCat;

      slot.expenses.sort(
        (a, b) => b.amount - a.amount || b.date.localeCompare(a.date),
      );

      if (slot.total > 0 && (!peakSlot || slot.total > peakSlot.total)) {
        peakSlot = slot;
      }
    }

    const hourlyAverage = totalSpent > 0 ? Math.round(totalSpent / 24) : 0;
    const rawMax = Math.max(0, ...slots.map((s) => s.total));
    const maxHourTotal = Math.max(10000, rawMax, hourlyAverage * 1.2);

    const zones = TIME_ZONES.map((z) => {
      let amount = 0;
      let count = 0;
      for (let h = z.startHour; h < z.endHour; h++) {
        amount += slots[h].total;
        count += slots[h].count;
      }
      const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
      return { ...z, amount, count, pct };
    });

    const peakZone =
      zones.reduce<(typeof zones)[number] | null>(
        (best, cur) =>
          cur.amount > 0 && (!best || cur.amount > best.amount) ? cur : best,
        null,
      );

    return {
      slots,
      rawMax,
      maxHourTotal,
      hourlyAverage,
      peakSlot,
      zones,
      peakZoneId: peakZone?.id ?? null,
    };
  }, [expenses, totalSpent]);

  const inspectedHour = hoveredHour ?? selectedHour;
  const inspectedSlot =
    inspectedHour !== null ? hourlyData.slots[inspectedHour] : null;
  const pinnedSlot =
    selectedHour !== null ? hourlyData.slots[selectedHour] : null;

  const avgLineBottomPct =
    hourlyData.hourlyAverage > 0
      ? Math.min(96, (hourlyData.hourlyAverage / hourlyData.maxHourTotal) * 100)
      : 0;

  const highlightedRange = useMemo(() => {
    if (!activeZone) return null;
    const found = TIME_ZONES.find((z) => z.id === activeZone);
    return found ? { start: found.startHour, end: found.endHour } : null;
  }, [activeZone]);

  return (
    <Card className="p-5">
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[var(--pin-bg)] text-[var(--pin-text)]">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                24시간대별 소비 집중도 (00시–24시)
              </h2>
              {hourlyData.peakSlot ? (
                <span className="rounded-full bg-[var(--pin-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--pin-text)]">
                  피크 {hourlyData.peakSlot.rangeLabel}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              한 달간 시간대별 누적 지출 분포를 확인하고 막대를 클릭해 세부 내역을 살펴보세요
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setChartMode("concentration")}
            className={cn(
              "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
              chartMode === "concentration"
                ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]",
            )}
          >
            집중도 막대
          </button>
          <button
            type="button"
            onClick={() => setChartMode("activity")}
            className={cn(
              "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
              chartMode === "activity"
                ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]",
            )}
          >
            활동별 누적
          </button>
          <button
            type="button"
            onClick={() => setChartMode("category")}
            className={cn(
              "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
              chartMode === "category"
                ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]",
            )}
          >
            카테고리별 누적
          </button>
        </div>
      </div>

      {expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-dashed)] py-12 text-center text-xs text-[var(--text-muted)]">
          <p>선택한 월에 지출 기록이 없습니다.</p>
          <p className="mt-1">
            일간 타임라인에 지출을 기록하면 00시–24시 시간대별 누적 분포가 표시됩니다.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Interactive Hover / Selected Details Bar */}
          <div className="flex min-h-9 flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs">
            {inspectedSlot ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {inspectedSlot.rangeLabel}
                  </span>
                  <span className="font-bold tabular-nums text-[var(--pin-text)]">
                    {formatCurrency(inspectedSlot.total)}
                  </span>
                  <span className="tabular-nums text-[var(--text-secondary)]">
                    ({inspectedSlot.sharePct}% · {inspectedSlot.count}건)
                  </span>
                  {inspectedSlot.topActivity ? (
                    <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      상위 활동: {ACTIVITY_TYPES[inspectedSlot.topActivity].label}
                    </span>
                  ) : null}
                  {inspectedSlot.topCategory ? (
                    <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                      상위 카테고리: {EXPENSE_CATEGORIES[inspectedSlot.topCategory].label}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {inspectedSlot.count > 0
                    ? selectedHour === inspectedSlot.hour
                      ? "아래 세부 내역 고정됨"
                      : "클릭하여 시간대 세부 내역 보기"
                    : "해당 시간대 지출 없음"}
                </span>
              </>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 text-[var(--text-muted)]">
                <span className="tabular-nums">
                  점선 기준: 24시간 평균 {formatCurrency(hourlyData.hourlyAverage)}
                  {hourlyData.peakSlot
                    ? ` · 최다 집중 ${hourlyData.peakSlot.rangeLabel} (${formatCurrency(hourlyData.peakSlot.total)}, ${hourlyData.peakSlot.sharePct}%)`
                    : ""}
                </span>
                {chartMode === "concentration" ? (
                  <span className="hidden items-center gap-1.5 text-[11px] sm:inline-flex">
                    <span>낮음</span>
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--pin-dot) 30%, var(--bg-subtle))",
                      }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{
                        backgroundColor:
                          "color-mix(in srgb, var(--pin-dot) 62%, var(--bg-subtle))",
                      }}
                    />
                    <span
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: "var(--pin-dot)" }}
                    />
                    <span>집중</span>
                  </span>
                ) : (
                  <span className="hidden text-[11px] sm:inline">
                    막대를 클릭하면 해당 시간대 지출 목록을 볼 수 있습니다
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Main 2-Part Bento Area: 24h Distribution Chart + 4 Time-of-Day Zones */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Left: 00시 ~ 24시 Bar Chart (8 cols on xl) */}
            <div className="xl:col-span-8">
              <div className="overflow-x-auto pb-1">
                <div className="min-w-[540px]">
                  {/* Zone Top Band Indicators */}
                  <div className="mb-1.5 grid grid-cols-4 text-center text-[10px] font-medium text-[var(--text-muted)]">
                    {TIME_ZONES.map((z) => {
                      const isPeakZone = hourlyData.peakZoneId === z.id;
                      const isActive = activeZone === z.id;
                      return (
                        <div
                          key={z.id}
                          className={cn(
                            "rounded-md py-0.5 transition-colors",
                            isActive
                              ? "bg-[var(--pin-bg)] font-semibold text-[var(--pin-text)]"
                              : isPeakZone
                                ? "text-[var(--text-secondary)]"
                                : "",
                          )}
                        >
                          {z.label} ({z.range})
                        </div>
                      );
                    })}
                  </div>

                  {/* Bar Plot Canvas (Exact height for mathematically accurate dashed avg line) */}
                  <div
                    className="relative rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/60 px-1.5 pt-4 pb-0"
                    onMouseLeave={() => setHoveredHour(null)}
                  >
                    {/* Subtle 6-hour vertical zone dividers (06시, 12시, 18시) */}
                    {[25, 50, 75].map((pct) => (
                      <div
                        key={pct}
                        className="pointer-events-none absolute inset-y-0 border-l border-dashed border-[var(--border-dashed)]/70"
                        style={{ left: `${pct}%` }}
                      />
                    ))}

                    <div className="relative h-[164px]">
                      {/* 24-Hour Average Dashed Reference Line */}
                      {hourlyData.hourlyAverage > 0 ? (
                        <div
                          className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[var(--text-muted)] opacity-75"
                          style={{ bottom: `${avgLineBottomPct}%` }}
                        />
                      ) : null}

                      {/* 24 Hourly Bars */}
                      <div className="relative z-10 flex h-full items-end gap-1">
                        {hourlyData.slots.map((slot) => {
                          const totalPct =
                            slot.total > 0
                              ? Math.max(
                                  4,
                                  Math.round(
                                    (slot.total / hourlyData.maxHourTotal) * 100,
                                  ),
                                )
                              : 0;
                          const intensity =
                            hourlyData.rawMax > 0
                              ? slot.total / hourlyData.rawMax
                              : 0;
                          const mixPct = Math.round(28 + intensity * 72);
                          const isPeak =
                            hourlyData.rawMax > 0 &&
                            slot.total === hourlyData.rawMax;
                          const isHovered = hoveredHour === slot.hour;
                          const isSelected = selectedHour === slot.hour;
                          const isDimmed =
                            highlightedRange !== null &&
                            (slot.hour < highlightedRange.start ||
                              slot.hour >= highlightedRange.end);

                          return (
                            <button
                              key={slot.hour}
                              type="button"
                              onMouseEnter={() => setHoveredHour(slot.hour)}
                              onFocus={() => setHoveredHour(slot.hour)}
                              onBlur={() => setHoveredHour(null)}
                              onClick={() =>
                                setSelectedHour((prev) =>
                                  prev === slot.hour ? null : slot.hour,
                                )
                              }
                              aria-label={`${slot.rangeLabel} 누적 지출 ${formatCurrency(slot.total)} (${slot.count}건)`}
                              aria-pressed={isSelected}
                              className={cn(
                                "group flex h-full flex-1 flex-col items-center justify-end cursor-pointer focus:outline-none transition-opacity",
                                isDimmed ? "opacity-30" : "opacity-100",
                              )}
                            >
                              {slot.total === 0 ? (
                                <div className="mx-auto mb-0.5 h-1 w-full max-w-[16px] rounded-full bg-[var(--border-default)]" />
                              ) : (
                                <div
                                  className="relative mx-auto w-full max-w-[18px]"
                                  style={{ height: `${totalPct}%` }}
                                >
                                  {/* Peak Indicator Dot */}
                                  {isPeak ? (
                                    <span
                                      className="pointer-events-none absolute -top-2.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[var(--pin-dot)]"
                                      aria-hidden="true"
                                    />
                                  ) : null}

                                  {chartMode === "concentration" ? (
                                    <div
                                      className={cn(
                                        "h-full w-full rounded-t-md transition-all",
                                        isSelected
                                          ? "ring-2 ring-[var(--pin-dot)] ring-offset-1 ring-offset-[var(--bg-card)] scale-x-105"
                                          : isHovered
                                            ? "scale-x-110 brightness-105"
                                            : "",
                                      )}
                                      style={{
                                        backgroundColor: isPeak
                                          ? "var(--pin-dot)"
                                          : `color-mix(in srgb, var(--pin-dot) ${mixPct}%, var(--bg-subtle))`,
                                      }}
                                    />
                                  ) : chartMode === "activity" ? (
                                    <div
                                      className={cn(
                                        "flex h-full w-full flex-col-reverse overflow-hidden rounded-t-md transition-all",
                                        isSelected
                                          ? "ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-card)] scale-x-105"
                                          : isHovered
                                            ? "opacity-100 scale-x-110"
                                            : "opacity-90",
                                      )}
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
                                              backgroundColor:
                                                ACTIVITY_TYPES[act].chartColor,
                                            }}
                                          />
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div
                                      className={cn(
                                        "flex h-full w-full flex-col-reverse overflow-hidden rounded-t-md transition-all",
                                        isSelected
                                          ? "ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-card)] scale-x-105"
                                          : isHovered
                                            ? "opacity-100 scale-x-110"
                                            : "opacity-90",
                                      )}
                                    >
                                      {EXPENSE_CATEGORY_LIST.map((cat) => {
                                        const part = slot.byCategory[cat] ?? 0;
                                        if (part <= 0) return null;
                                        const partPct = (part / slot.total) * 100;
                                        return (
                                          <div
                                            key={cat}
                                            style={{
                                              height: `${partPct}%`,
                                              backgroundColor:
                                                EXPENSE_CATEGORIES[cat].chartColor,
                                            }}
                                          />
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* X-Axis Hour Numbers (00 .. 23) */}
                  <div className="mt-1.5 flex items-center gap-1 px-1.5">
                    {hourlyData.slots.map((slot) => {
                      const isPeak =
                        hourlyData.rawMax > 0 &&
                        slot.total === hourlyData.rawMax;
                      const isActive =
                        hoveredHour === slot.hour || selectedHour === slot.hour;
                      return (
                        <button
                          key={slot.hour}
                          type="button"
                          onMouseEnter={() => setHoveredHour(slot.hour)}
                          onMouseLeave={() => setHoveredHour(null)}
                          onClick={() =>
                            setSelectedHour((prev) =>
                              prev === slot.hour ? null : slot.hour,
                            )
                          }
                          className={cn(
                            "flex-1 text-center text-[10px] tabular-nums cursor-pointer transition-colors",
                            isActive
                              ? "font-bold text-[var(--text-primary)]"
                              : isPeak
                                ? "font-bold text-[var(--pin-text)]"
                                : "text-[var(--text-muted)]",
                          )}
                        >
                          {pad2(slot.hour)}
                        </button>
                      );
                    })}
                  </div>

                  {/* 00시 – 24시 Boundary Axis Scale */}
                  <div className="mt-1 flex items-center justify-between px-1 text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                    <span>00시</span>
                    <span>06시</span>
                    <span>12시</span>
                    <span>18시</span>
                    <span>24시</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: 4 Time-of-Day Concentration Breakdown (4 cols on xl) */}
            <div className="grid grid-cols-2 gap-2.5 xl:col-span-4 xl:grid-cols-1">
              {hourlyData.zones.map((zone) => {
                const isPeakZone = hourlyData.peakZoneId === zone.id;
                const isActive = activeZone === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onMouseEnter={() => setHoveredZone(zone.id)}
                    onMouseLeave={() => setHoveredZone(null)}
                    onFocus={() => setHoveredZone(zone.id)}
                    onBlur={() => setHoveredZone(null)}
                    onClick={() =>
                      setPinnedZone((prev) => (prev === zone.id ? null : zone.id))
                    }
                    aria-pressed={pinnedZone === zone.id}
                    className={cn(
                      "flex flex-col justify-between rounded-xl border p-3 text-left transition-all cursor-pointer",
                      isActive
                        ? "border-[var(--pin-border)] bg-[var(--pin-bg)]/70"
                        : "border-[var(--border-default)] bg-[var(--bg-subtle)]/60 hover:border-[var(--border-dashed)]",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-lg",
                            isPeakZone
                              ? "bg-[var(--pin-bg)] text-[var(--pin-text)]"
                              : "bg-[var(--bg-card)] text-[var(--text-secondary)]",
                          )}
                        >
                          <ZoneIcon id={zone.id} className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {zone.label}
                          </span>
                          <span className="ml-1 text-[11px] tabular-nums text-[var(--text-muted)]">
                            {zone.range}
                          </span>
                        </div>
                      </div>
                      {isPeakZone ? (
                        <span className="rounded-full bg-[var(--pin-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--pin-text)]">
                          집중
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-2">
                      <div className="flex items-baseline justify-between gap-1 tabular-nums">
                        <span className="text-sm font-bold text-[var(--text-primary)]">
                          {formatCurrency(zone.amount)}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          <strong
                            className={cn(
                              "font-semibold",
                              isPeakZone
                                ? "text-[var(--pin-text)]"
                                : "text-[var(--text-primary)]",
                            )}
                          >
                            {zone.pct}%
                          </strong>{" "}
                          · {zone.count}건
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.min(100, zone.pct)}%`,
                            backgroundColor: isPeakZone
                              ? "var(--pin-dot)"
                              : "var(--accent-primary)",
                          }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pinned Hour Expense List Drawer */}
          {pinnedSlot ? (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/60 p-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {pinnedSlot.rangeLabel} 지출 내역
                  </span>
                  <span className="rounded-full bg-[var(--pin-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--pin-text)]">
                    {formatCurrency(pinnedSlot.total)} · {pinnedSlot.count}건
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHour(null)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  닫기
                </button>
              </div>

              {pinnedSlot.expenses.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  이 시간대에는 기록된 지출이 없습니다.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {pinnedSlot.expenses.slice(0, 6).map((exp) => (
                    <Link
                      key={exp.id}
                      href={`/dashboard?date=${exp.date}`}
                      className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-2 text-xs transition-colors hover:border-[var(--pin-border)]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {exp.title}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                          <span>
                            {exp.date.slice(5)} {formatMinutes(exp.minute)}
                          </span>
                          <span>·</span>
                          <span>{ACTIVITY_TYPES[exp.linkedActivityType].label}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                        <span className="font-semibold text-[var(--pin-text)]">
                          {formatCurrency(exp.amount)}
                        </span>
                        <ArrowRight className="h-3 w-3 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--pin-text)]" />
                      </div>
                    </Link>
                  ))}
                  {pinnedSlot.expenses.length > 6 ? (
                    <div className="flex items-center justify-center rounded-xl border border-dashed border-[var(--border-dashed)] px-3 py-2 text-[11px] tabular-nums text-[var(--text-muted)]">
                      외 {pinnedSlot.expenses.length - 6}건 더 있음
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}
