"use client";

import { useMemo, useState } from "react";
import { Gauge, Plus, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { ACTIVITY_TYPES } from "@/constants/categories";
import { ActivityIcon, ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { formatMinutes } from "@/lib/date";
import { cn, formatCurrency } from "@/lib/utils";
import type { ActivityType, ExpenseCategory, RoutineActivityType } from "@/types";

type ScenarioId = "weekday" | "weekend";

interface DemoRoutine {
  id: string;
  startMinute: number;
  endMinute: number;
  activityType: RoutineActivityType;
  title: string;
}

interface DemoPin {
  id: string;
  minute: number;
  title: string;
  amount: number;
  category: ExpenseCategory;
  isUserAdded?: boolean;
}

interface PlayPreset {
  id: string;
  label: string;
  amount: number;
  category: ExpenseCategory;
  minute: number;
}

const START_HOUR = 8;
const END_HOUR = 22;
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;
const DAILY_LIMIT = 30000;

const SCENARIOS: Record<
  ScenarioId,
  {
    label: string;
    dateLabel: string;
    nowMinute: number;
    routines: DemoRoutine[];
    initialPins: DemoPin[];
    presets: PlayPreset[];
  }
> = {
  weekday: {
    label: "평일 루틴",
    dateLabel: "목요일 · 집중 데이",
    nowMinute: 15 * 60 + 25,
    routines: [
      { id: "r1", startMinute: 8 * 60, endMinute: 9 * 60, activityType: "commute", title: "출근 · 이동" },
      { id: "r2", startMinute: 9 * 60, endMinute: 12 * 60, activityType: "study", title: "오전 집중 학업" },
      { id: "r3", startMinute: 12 * 60, endMinute: 13 * 60 + 15, activityType: "meal", title: "점심 식사" },
      { id: "r4", startMinute: 13 * 60 + 30, endMinute: 17 * 60 + 30, activityType: "work", title: "프로젝트 작업" },
      { id: "r5", startMinute: 18 * 60, endMinute: 19 * 60 + 30, activityType: "exercise", title: "저녁 러닝" },
      { id: "r6", startMinute: 20 * 60, endMinute: 21 * 60 + 45, activityType: "rest", title: "휴식 · 독서" },
    ],
    initialPins: [
      { id: "p1", minute: 8 * 60 + 35, title: "지하철 교통비", amount: 1500, category: "transport" },
      { id: "p2", minute: 12 * 60 + 30, title: "든든한 백반", amount: 9500, category: "food" },
    ],
    presets: [
      { id: "pre-coffee", label: "아메리카노", amount: 4500, category: "cafe", minute: 10 * 60 + 20 },
      { id: "pre-snack", label: "오후 당충전 간식", amount: 3500, category: "cafe", minute: 15 * 60 + 10 },
      { id: "pre-protein", label: "프로틴 음료", amount: 2900, category: "living", minute: 19 * 60 + 5 },
      { id: "pre-ebook", label: "전자책 구매", amount: 12500, category: "culture", minute: 20 * 60 + 40 },
    ],
  },
  weekend: {
    label: "주말 루틴",
    dateLabel: "토요일 · 리프레시",
    nowMinute: 16 * 60 + 40,
    routines: [
      { id: "w1", startMinute: 8 * 60, endMinute: 10 * 60, activityType: "sleep", title: "꿀잠 · 늦잠" },
      { id: "w2", startMinute: 10 * 60 + 30, endMinute: 12 * 60, activityType: "meal", title: "브런치 타임" },
      { id: "w3", startMinute: 13 * 60, endMinute: 17 * 60, activityType: "outing", title: "성수동 친구 모임" },
      { id: "w4", startMinute: 17 * 60 + 30, endMinute: 19 * 60, activityType: "meal", title: "저녁 파스타" },
      { id: "w5", startMinute: 19 * 60 + 30, endMinute: 21 * 60 + 45, activityType: "rest", title: "집에서 영화 감상" },
    ],
    initialPins: [
      { id: "wp1", minute: 11 * 60 + 25, title: "브런치 세트", amount: 14500, category: "food" },
      { id: "wp2", minute: 15 * 60 + 10, title: "라떼 & 휘낭시에", amount: 8800, category: "cafe" },
    ],
    presets: [
      { id: "wpre-taxi", label: "모임 이동 택시", amount: 7200, category: "transport", minute: 13 * 60 + 50 },
      { id: "wpre-prop", label: "소품샵 쇼핑", amount: 12000, category: "shopping", minute: 16 * 60 + 25 },
      { id: "wpre-dinner", label: "저녁 파스타", amount: 16000, category: "food", minute: 18 * 60 + 25 },
      { id: "wpre-popcorn", label: "영화 간식", amount: 4200, category: "cafe", minute: 20 * 60 + 35 },
    ],
  },
};

function findMatchedActivity(minute: number, routines: DemoRoutine[]): ActivityType {
  const matched = routines.find((r) => r.startMinute <= minute && minute < r.endMinute);
  return matched ? matched.activityType : "unassigned";
}

export function InteractiveTimelinePreview() {
  const [scenario, setScenario] = useState<ScenarioId>("weekday");
  const [addedByScenario, setAddedByScenario] = useState<Record<ScenarioId, DemoPin[]>>({
    weekday: [],
    weekend: [],
  });
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<{ pinId: string; label: string; activityLabel: string } | null>(null);

  const current = SCENARIOS[scenario];
  const addedPins = addedByScenario[scenario];

  const allPins = useMemo(
    () => [...current.initialPins, ...addedPins],
    [current.initialPins, addedPins],
  );

  const totalSpent = useMemo(
    () => allPins.reduce((sum, p) => sum + p.amount, 0),
    [allPins],
  );

  const routineTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of current.routines) {
      let sum = 0;
      for (const p of allPins) {
        if (r.startMinute <= p.minute && p.minute < r.endMinute) {
          sum += p.amount;
        }
      }
      if (sum > 0) map.set(r.id, sum);
    }
    return map;
  }, [current.routines, allPins]);

  const usagePct = Math.round((totalSpent / DAILY_LIMIT) * 100);
  const paceStatus = usagePct >= 100 ? "exceeded" : usagePct >= 80 ? "warning" : "ok";

  const selectedPin = useMemo(() => {
    const found = allPins.find((p) => p.id === selectedPinId);
    return found ?? allPins[allPins.length - 1] ?? null;
  }, [allPins, selectedPinId]);

  const selectedActivity: ActivityType | null = selectedPin
    ? findMatchedActivity(selectedPin.minute, current.routines)
    : null;

  const handleTogglePreset = (preset: PlayPreset) => {
    const existing = addedPins.find((p) => p.id === preset.id);
    if (existing) {
      setAddedByScenario((prev) => ({
        ...prev,
        [scenario]: prev[scenario].filter((p) => p.id !== preset.id),
      }));
      if (selectedPinId === preset.id) setSelectedPinId(null);
      setUndoToast(null);
      return;
    }

    const newPin: DemoPin = {
      id: preset.id,
      minute: preset.minute,
      title: preset.label,
      amount: preset.amount,
      category: preset.category,
      isUserAdded: true,
    };

    const matchedAct = findMatchedActivity(preset.minute, current.routines);
    setAddedByScenario((prev) => ({
      ...prev,
      [scenario]: [...prev[scenario], newPin],
    }));
    setSelectedPinId(preset.id);
    setUndoToast({
      pinId: preset.id,
      label: preset.label,
      activityLabel: ACTIVITY_TYPES[matchedAct].label,
    });
  };

  const handleUndo = () => {
    if (!undoToast) return;
    const targetId = undoToast.pinId;
    setAddedByScenario((prev) => ({
      ...prev,
      [scenario]: prev[scenario].filter((p) => p.id !== targetId),
    }));
    if (selectedPinId === targetId) setSelectedPinId(null);
    setUndoToast(null);
  };

  const handleReset = () => {
    setAddedByScenario((prev) => ({ ...prev, [scenario]: [] }));
    setSelectedPinId(null);
    setUndoToast(null);
  };

  const getTopPct = (minute: number) =>
    Math.max(0, Math.min(100, ((minute - START_HOUR * 60) / TOTAL_MINUTES) * 100));

  const getHeightPct = (start: number, end: number) =>
    Math.max(4, ((end - start) / TOTAL_MINUTES) * 100);

  const hourMarks = [8, 10, 12, 14, 16, 18, 20, 22];

  return (
    <div className="relative">
      {/* Subtle dual-tone ambient glow (Cool Blue + Warm Coral) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -z-10 rounded-[2rem] opacity-70 blur-2xl dark:opacity-40"
        style={{
          background:
            "radial-gradient(circle at 20% 20%, rgba(37,99,235,0.16), transparent 55%), radial-gradient(circle at 85% 75%, rgba(249,115,22,0.16), transparent 55%)",
        }}
      />

      <div className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-sm">
        {/* Top Window Chrome + Scenario Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] bg-[var(--bg-subtle)]/60 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
            <span className="text-xs font-semibold text-[var(--text-primary)]">
              직접 눌러보는 24h 타임라인
            </span>
            <span className="hidden rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] sm:inline-block">
              {current.dateLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-xl bg-[var(--bg-card)] p-0.5 text-[11px] font-medium border border-[var(--border-default)]">
              {(["weekday", "weekend"] as ScenarioId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setScenario(id);
                    setSelectedPinId(null);
                    setUndoToast(null);
                  }}
                  className={cn(
                    "rounded-lg px-2.5 py-1 transition-colors cursor-pointer",
                    scenario === id
                      ? "bg-[var(--accent-primary)] font-semibold text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  {SCENARIOS[id].label}
                </button>
              ))}
            </div>

            {addedPins.length > 0 ? (
              <button
                type="button"
                onClick={handleReset}
                aria-label="체험 타임라인 초기화"
                title="초기화"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="space-y-3.5 p-4">
          {/* Live Mini Budget Pacemaker */}
          <div
            className={cn(
              "rounded-xl border px-3 py-2.5 transition-colors",
              paceStatus === "exceeded"
                ? "border-red-300/90 bg-red-50/60 dark:border-red-500/60 dark:bg-red-950/25"
                : paceStatus === "warning"
                  ? "border-amber-400/90 bg-amber-50/70 dark:border-amber-500/70 dark:bg-amber-950/25"
                  : "border-[var(--border-default)] bg-[var(--bg-subtle)]/70",
            )}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <Gauge
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    paceStatus === "exceeded"
                      ? "text-[#EF4444]"
                      : paceStatus === "warning"
                        ? "text-[#F59E0B]"
                        : "text-[#10B981]",
                  )}
                />
                <span className="truncate font-semibold text-[var(--text-primary)]">
                  오늘 지출 페이스
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                    paceStatus === "exceeded"
                      ? "bg-red-100 text-red-700 dark:bg-red-950/80 dark:text-red-300"
                      : paceStatus === "warning"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
                  )}
                >
                  {paceStatus === "exceeded" ? "한도 초과" : paceStatus === "warning" ? "한도 임박" : "여유"}
                </span>
              </div>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span
                  className={cn(
                    "font-bold",
                    paceStatus === "exceeded" ? "text-[#EF4444]" : "text-[var(--text-primary)]",
                  )}
                >
                  {formatCurrency(totalSpent)}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  / {formatCurrency(DAILY_LIMIT)}
                </span>
              </div>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, usagePct)}%`,
                  backgroundColor:
                    paceStatus === "exceeded"
                      ? "var(--status-danger)"
                      : paceStatus === "warning"
                        ? "var(--status-warn)"
                        : "var(--status-ok)",
                }}
              />
            </div>
          </div>

          {/* 1-Click Preset Chips Bar */}
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <p className="flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                <Sparkles className="h-3 w-3 text-[var(--pin-dot)]" />
                프리셋을 눌러 타임라인에 지출 핀을 꽂아보세요
              </p>
              <span className="text-[10px] tabular-nums text-[var(--text-muted)]">
                {addedPins.length}/{current.presets.length} 추가됨
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {current.presets.map((preset) => {
                const isAdded = addedPins.some((p) => p.id === preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleTogglePreset(preset)}
                    aria-pressed={isAdded}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer active:scale-[0.97]",
                      isAdded
                        ? "border-[var(--pin-border)] bg-[var(--pin-bg)] text-[var(--pin-text)] font-semibold"
                        : "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--pin-border)] hover:bg-[var(--pin-bg)]/60",
                    )}
                  >
                    <ExpenseCategoryIcon category={preset.category} className="h-3 w-3 shrink-0" />
                    <span>{preset.label}</span>
                    <span className="tabular-nums opacity-80">
                      {formatCurrency(preset.amount)}
                    </span>
                    {!isAdded ? <Plus className="h-3 w-3 text-[var(--text-muted)]" /> : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Interactive Mini 24h Timeline Canvas */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 py-3">
            <div className="relative h-[324px]">
              {/* Hour Gridlines */}
              {hourMarks.map((hour) => {
                const top = getTopPct(hour * 60);
                return (
                  <div
                    key={hour}
                    className="pointer-events-none absolute inset-x-0 flex items-center"
                    style={{ top: `${top}%` }}
                  >
                    <span className="w-11 shrink-0 -translate-y-1/2 pr-2 text-right text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
                      {String(hour).padStart(2, "0")}:00
                    </span>
                    <div className="h-px flex-1 border-t border-[var(--border-default)]/80" />
                  </div>
                );
              })}

              {/* Track Area */}
              <div className="absolute inset-y-0 left-11 right-2">
                {/* Current Time Indicator */}
                <div
                  className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                  style={{ top: `${getTopPct(current.nowMinute)}%` }}
                >
                  <span className="-ml-1 h-2 w-2 rounded-full bg-[var(--status-danger)]" />
                  <div className="h-[1.5px] flex-1 bg-[var(--status-danger)]/85" />
                </div>

                {/* Routine Blocks */}
                {current.routines.map((routine) => {
                  const meta = ACTIVITY_TYPES[routine.activityType];
                  const top = getTopPct(routine.startMinute);
                  const height = getHeightPct(routine.startMinute, routine.endMinute);
                  const blockTotal = routineTotals.get(routine.id) ?? 0;
                  const isCompact = routine.endMinute - routine.startMinute <= 75;

                  return (
                    <div
                      key={routine.id}
                      className="absolute left-1 right-1 overflow-hidden rounded-xl px-2.5 py-1.5 transition-all"
                      style={{
                        top: `calc(${top}% + 1px)`,
                        height: `calc(${height}% - 2px)`,
                        backgroundColor: meta.bgVar,
                        color: meta.fgVar,
                        borderLeft: `3px solid ${meta.fgVar}`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <ActivityIcon type={routine.activityType} className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate text-xs font-semibold">
                            {routine.title}
                          </span>
                          {!isCompact ? (
                            <span className="hidden text-[10px] tabular-nums opacity-75 sm:inline">
                              {formatMinutes(routine.startMinute)}–{formatMinutes(routine.endMinute)}
                            </span>
                          ) : null}
                        </div>
                        {blockTotal > 0 ? (
                          <span className="hidden shrink-0 rounded-full bg-[var(--bg-card)]/85 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[var(--pin-text)] sm:inline-flex">
                            {formatCurrency(blockTotal)}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}

                {/* Expense Pins (Warm Coral Orange) */}
                {allPins.map((pin) => {
                  const isSelected = selectedPin?.id === pin.id;
                  return (
                    <button
                      key={pin.id}
                      type="button"
                      onClick={() => setSelectedPinId(pin.id)}
                      style={{ top: `${getTopPct(pin.minute)}%` }}
                      className={cn(
                        "absolute right-2 z-30 inline-flex -translate-y-1/2 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shadow-xs transition-all cursor-pointer",
                        "border-[var(--pin-border)] bg-[var(--pin-bg)] text-[var(--pin-text)]",
                        isSelected
                          ? "ring-2 ring-[var(--pin-dot)]/50 scale-[1.03]"
                          : "hover:scale-[1.03]",
                        pin.isUserAdded && "animate-pin-pop",
                      )}
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pin-dot)]" />
                      <span className="max-w-[92px] truncate sm:max-w-[120px]">{pin.title}</span>
                      <span className="tabular-nums font-bold">
                        {formatCurrency(pin.amount)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Inspector / Live Auto-Match & Undo Feedback */}
          {undoToast ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs text-white dark:bg-slate-800">
              <div className="min-w-0 truncate">
                <span className="font-semibold">[{undoToast.label}]</span>{" "}
                <span className="text-slate-300">
                  → <strong>{undoToast.activityLabel}</strong> 활동에 자동 매칭됨
                </span>
              </div>
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2 py-1 text-[11px] font-semibold text-amber-300 transition-colors hover:bg-white/25 cursor-pointer"
              >
                <Undo2 className="h-3 w-3" />
                되돌리기
              </button>
            </div>
          ) : selectedPin && selectedActivity ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span className="rounded-full bg-[var(--pin-bg)] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[var(--pin-text)]">
                  {formatMinutes(selectedPin.minute)}
                </span>
                <span className="truncate font-semibold text-[var(--text-primary)]">
                  {selectedPin.title}
                </span>
                <span className="tabular-nums font-bold text-[var(--pin-text)]">
                  {formatCurrency(selectedPin.amount)}
                </span>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: ACTIVITY_TYPES[selectedActivity].bgVar,
                  color: ACTIVITY_TYPES[selectedActivity].fgVar,
                }}
              >
                <ActivityIcon type={selectedActivity} className="h-3 w-3" />
                자동 매칭: {ACTIVITY_TYPES[selectedActivity].label}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
