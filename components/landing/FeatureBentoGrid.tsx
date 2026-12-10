"use client";

import { useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  Clock,
  Download,
  Gauge,
  Moon,
  MoveVertical,
  Smile,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from "lucide-react";
import { ACTIVITY_TYPES, MOOD_OPTIONS, ROUTINE_ACTIVITY_LIST } from "@/constants/categories";
import { ActivityIcon } from "@/components/ui/ActivityIcon";
import { Card } from "@/components/ui/Card";
import { cn, formatCurrency } from "@/lib/utils";
import type { RoutineActivityType } from "@/types";

type ZoneKey = "all" | "dawn" | "morning" | "afternoon" | "evening";
type PacePreviewMode = "ok" | "warning" | "exceeded";

const HOURLY_SAMPLE = [
  4, 2, 0, 0, 0, 3,
  12, 18, 34, 26, 22, 28,
  68, 42, 36, 54, 48, 40,
  74, 100, 86, 58, 30, 14,
];

const ZONES: Array<{
  id: Exclude<ZoneKey, "all">;
  label: string;
  range: [number, number];
  share: string;
}> = [
  { id: "dawn", label: "새벽", range: [0, 6], share: "4%" },
  { id: "morning", label: "오전", range: [6, 12], share: "19%" },
  { id: "afternoon", label: "오후", range: [12, 18], share: "34%" },
  { id: "evening", label: "저녁·밤", range: [18, 24], share: "43%" },
];

const PACE_STATES: Record<
  PacePreviewMode,
  {
    chipLabel: string;
    statusLabel: string;
    spent: number;
    limit: number;
    pct: number;
    delta: string;
    color: string;
    containerClass: string;
    badgeClass: string;
    textClass: string;
  }
> = {
  ok: {
    chipLabel: "여유",
    statusLabel: "여유",
    spent: 14500,
    limit: 26600,
    pct: 55,
    delta: "₩12,100 남음",
    color: "var(--status-ok)",
    containerClass: "border-[var(--border-default)] bg-[var(--bg-subtle)]/70",
    badgeClass: "bg-emerald-100/90 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300",
    textClass: "text-[#059669] dark:text-[#34D399]",
  },
  warning: {
    chipLabel: "임박",
    statusLabel: "한도 임박",
    spent: 23400,
    limit: 26600,
    pct: 88,
    delta: "₩3,200 남음",
    color: "var(--status-warn)",
    containerClass:
      "border-amber-400/90 bg-amber-50/70 ring-1 ring-amber-400/20 dark:border-amber-500/70 dark:bg-amber-950/25",
    badgeClass: "bg-amber-100/90 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300",
    textClass: "text-[#D97706] dark:text-[#FBBF24]",
  },
  exceeded: {
    chipLabel: "초과",
    statusLabel: "한도 초과",
    spent: 31200,
    limit: 26600,
    pct: 117,
    delta: "+₩4,600 초과",
    color: "var(--status-danger)",
    containerClass:
      "border-red-300/90 bg-red-50/60 dark:border-red-500/60 dark:bg-red-950/25",
    badgeClass: "bg-red-100/90 text-red-700 dark:bg-red-950/70 dark:text-red-300",
    textClass: "text-[#EF4444]",
  },
};

const ACTIVITY_EXAMPLES: Record<
  RoutineActivityType,
  { time: string; expense: string; amount: number; insight: string }
> = {
  sleep: {
    time: "00:30",
    expense: "새벽 OTT 정기결제",
    amount: 9500,
    insight: "자정을 넘는 수면 블록도 당일·익일로 자동 분할돼요",
  },
  study: {
    time: "15:10",
    expense: "아이스 아메리카노",
    amount: 4500,
    insight: "집중 학업 중 카페·간식 비중을 자동으로 집계해요",
  },
  work: {
    time: "14:20",
    expense: "팀 오후 커피",
    amount: 5500,
    insight: "업무 시간대 소액 반복 지출을 한눈에 파악해요",
  },
  meal: {
    time: "12:30",
    expense: "점심 백반 정식",
    amount: 10000,
    insight: "식사 일과와 식비 예산을 연결해 월간 추이를 추적해요",
  },
  rest: {
    time: "21:15",
    expense: "배달 야식 치킨",
    amount: 21000,
    insight: "퇴근 후 휴식 시간대 충동 소비 여부를 진단해 줘요",
  },
  outing: {
    time: "19:30",
    expense: "성수동 모임 저녁",
    amount: 28000,
    insight: "외출·모임 시간대 소비가 월 지출의 몇 %인지 보여줘요",
  },
  exercise: {
    time: "19:00",
    expense: "프로틴 음료",
    amount: 3200,
    insight: "건강 루틴에 투자한 소비도 깔끔하게 구분돼요",
  },
  commute: {
    time: "08:30",
    expense: "지하철 · 버스 교통비",
    amount: 1500,
    insight: "출퇴근·등교 이동 중 1클릭 프리셋으로 1초 만에 기록해요",
  },
};

function ZoneMiniIcon({ id }: { id: Exclude<ZoneKey, "all"> }) {
  switch (id) {
    case "dawn":
      return <Moon className="h-3 w-3" />;
    case "morning":
      return <Sunrise className="h-3 w-3" />;
    case "afternoon":
      return <Sun className="h-3 w-3" />;
    case "evening":
      return <Sunset className="h-3 w-3" />;
  }
}

export function FeatureBentoGrid() {
  const [selectedZone, setSelectedZone] = useState<ZoneKey>("evening");
  const [paceMode, setPaceMode] = useState<PacePreviewMode>("warning");
  const [activeActivity, setActiveActivity] = useState<RoutineActivityType>("study");

  const activePace = PACE_STATES[paceMode];
  const activityExample = ACTIVITY_EXAMPLES[activeActivity];
  const activeMeta = ACTIVITY_TYPES[activeActivity];

  const zoneRange =
    selectedZone === "all"
      ? null
      : (ZONES.find((z) => z.id === selectedZone)?.range ?? null);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
      {/* 1. Interactive 24h Hourly Spending Concentration (Wide 7 cols) */}
      <Card className="flex flex-col justify-between p-5 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--pin-bg)] text-[var(--pin-text)]">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    24시간대별 소비 집중도
                  </h3>
                  <span className="rounded-full bg-[var(--pin-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--pin-text)]">
                    피크 19:00–20:00
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  한 달 지출이 어느 시간대에 몰리는지 00시~24시 그래프로 한눈에 포착하세요.
                </p>
              </div>
            </div>
          </div>

          {/* Zone Filter Chips */}
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedZone("all")}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                selectedZone === "all"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                  : "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              24시간 전체
            </button>
            {ZONES.map((z) => {
              const active = selectedZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZone(active ? "all" : z.id)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                    active
                      ? "border-[var(--pin-border)] bg-[var(--pin-bg)] font-semibold text-[var(--pin-text)]"
                      : "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <ZoneMiniIcon id={z.id} />
                  <span>{z.label}</span>
                  <span className="tabular-nums opacity-80">{z.share}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mini 24-Bar Plot */}
        <div className="mt-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-canvas)]/70 p-3">
          <div className="relative flex h-28 items-end gap-1">
            {/* Average dashed line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--text-muted)]/60"
              style={{ bottom: "36%" }}
            />
            {HOURLY_SAMPLE.map((val, hour) => {
              const inRange =
                !zoneRange || (hour >= zoneRange[0] && hour < zoneRange[1]);
              const isPeak = val === 100;
              const mixPct = Math.round(28 + (val / 100) * 72);
              return (
                <div
                  key={hour}
                  className={cn(
                    "flex h-full flex-1 flex-col items-center justify-end transition-opacity duration-200",
                    inRange ? "opacity-100" : "opacity-25",
                  )}
                  title={`${String(hour).padStart(2, "0")}:00`}
                >
                  {val === 0 ? (
                    <div className="mb-0.5 h-1 w-full rounded-full bg-[var(--border-default)]" />
                  ) : (
                    <div
                      className="w-full rounded-t-sm transition-all duration-300"
                      style={{
                        height: `${Math.max(8, val)}%`,
                        backgroundColor: isPeak
                          ? "var(--pin-dot)"
                          : `color-mix(in srgb, var(--pin-dot) ${mixPct}%, var(--bg-subtle))`,
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between text-[10px] font-medium tabular-nums text-[var(--text-muted)]">
            <span>00시</span>
            <span>06시</span>
            <span>12시</span>
            <span>18시</span>
            <span>24시</span>
          </div>
        </div>
      </Card>

      {/* 2. Interactive Daily Budget Pacemaker (5 cols) */}
      <Card className="flex flex-col justify-between p-5 lg:col-span-5">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <Gauge className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  일일 예산 페이스메이커
                </h3>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  월 남은 예산 ÷ 남은 일수로 <strong>오늘의 권장 한도</strong>를 실시간 추적해요.
                </p>
              </div>
            </div>
          </div>

          {/* Playful State Switcher */}
          <div className="mt-4 grid grid-cols-3 rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-medium">
            {(["ok", "warning", "exceeded"] as PacePreviewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPaceMode(mode)}
                className={cn(
                  "rounded-lg py-1.5 transition-colors cursor-pointer",
                  paceMode === mode
                    ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {PACE_STATES[mode].chipLabel} 상태
              </button>
            ))}
          </div>
        </div>

        {/* Live Replica of BudgetPacemakerBox */}
        <div
          className={cn(
            "mt-4 rounded-xl border p-3.5 transition-all duration-200",
            activePace.containerClass,
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Gauge className={cn("h-3.5 w-3.5", activePace.textClass)} />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                오늘 지출 vs 권장 한도
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                  activePace.badgeClass,
                )}
              >
                {activePace.statusLabel}
              </span>
            </div>
            <span className={cn("text-xs font-bold tabular-nums", activePace.textClass)}>
              {activePace.pct}%
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2 tabular-nums">
            <p className="text-base font-bold tracking-tight text-[var(--text-primary)]">
              <span className={cn(paceMode === "exceeded" && "text-[#EF4444]")}>
                {formatCurrency(activePace.spent)}
              </span>
              <span className="mx-1 font-normal text-[var(--text-muted)]">/</span>
              <span className="text-sm font-semibold text-[var(--text-secondary)]">
                {formatCurrency(activePace.limit)}
              </span>
            </p>
            <span className={cn("text-xs font-semibold", activePace.textClass)}>
              {activePace.delta}
            </span>
          </div>

          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-card)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.min(100, activePace.pct)}%`,
                backgroundColor: activePace.color,
              }}
            />
          </div>
          <p className="mt-2 text-[11px] tabular-nums text-[var(--text-secondary)]">
            오늘 권장 한도 · 남은 18일 기준 자동 계산
          </p>
        </div>
      </Card>

      {/* 3. Interactive 8 Activity Types Matrix (5 cols) */}
      <Card className="flex flex-col justify-between p-5 lg:col-span-5">
        <div>
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[var(--accent-primary)] dark:bg-blue-950/60">
              <MoveVertical className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                8가지 일과 유형 · 자동 매칭
              </h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                15분 스냅 드래그 &amp; 자정 자동 분할. 일과를 클릭해 매칭 예시를 확인하세요.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {ROUTINE_ACTIVITY_LIST.map((code) => {
              const meta = ACTIVITY_TYPES[code];
              const isSelected = activeActivity === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setActiveActivity(code)}
                  style={{
                    backgroundColor: meta.bgVar,
                    color: meta.fgVar,
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer",
                    isSelected
                      ? "ring-2 ring-[var(--accent-primary)] ring-offset-1 ring-offset-[var(--bg-card)] scale-[1.03]"
                      : "opacity-85 hover:opacity-100",
                  )}
                >
                  <ActivityIcon type={code} className="h-3.5 w-3.5" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Matched Context Preview Box */}
        <div
          className="mt-4 rounded-xl border border-[var(--border-default)] p-3 transition-colors"
          style={{
            backgroundColor: activeMeta.bgVar,
            borderLeftWidth: "3px",
            borderLeftColor: activeMeta.fgVar,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: activeMeta.fgVar }}>
              <ActivityIcon type={activeActivity} className="h-3.5 w-3.5" />
              <span>{activeMeta.label} 중 지출 매칭</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pin-border)] bg-[var(--pin-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--pin-text)]">
              {activityExample.time} · {activityExample.expense} {formatCurrency(activityExample.amount)}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-primary)]">
            {activityExample.insight}
          </p>
        </div>
      </Card>

      {/* 4. Spending Pattern Diagnostics (7 cols) */}
      <Card className="flex flex-col justify-between p-5 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[var(--accent-primary)] dark:bg-blue-950/60">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  나의 소비 패턴 자동 진단
                </h3>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  일과 · 기분 · 요일 분석
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                쌓인 기록을 분석해 나도 몰랐던 소비 습관을 문장으로 요약해 드려요.
              </p>
            </div>
          </div>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <li className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--pin-bg)] text-[var(--pin-text)]">
              <ActivityIcon type="outing" className="h-4 w-4" />
            </span>
            <div className="min-w-0 text-xs leading-relaxed text-[var(--text-primary)]">
              <span className="block text-[10px] font-semibold text-[var(--text-muted)]">
                활동별 최다 소비
              </span>
              <strong className="font-semibold text-[var(--pin-text)]">외출·모임</strong>{" "}
              시간대 지출이 전체의{" "}
              <strong className="font-semibold tabular-nums text-[var(--pin-text)]">41%</strong>
              를 차지하고 있어요.
            </div>
          </li>

          <li className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div className="min-w-0 text-xs leading-relaxed text-[var(--text-primary)]">
              <span className="block text-[10px] font-semibold text-[var(--text-muted)]">
                주말 vs 평일 비교
              </span>
              주말 일평균 지출이 평일보다{" "}
              <strong className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                1.6배
              </strong>{" "}
              높은 패턴이에요.
            </div>
          </li>

          <li className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3 sm:col-span-2">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[var(--accent-primary)] dark:bg-blue-950/60">
              <Smile className="h-4 w-4" />
            </span>
            <div className="min-w-0 text-xs leading-relaxed text-[var(--text-primary)]">
              <span className="block text-[10px] font-semibold text-[var(--text-muted)]">
                회고 기분 × 소비 상관관계
              </span>
              하루 회고 기분이{" "}
              <strong className="font-semibold text-[var(--accent-primary)]">아쉬움 😅</strong>인
              날은 만족한 날보다 평균{" "}
              <strong className="font-semibold tabular-nums text-[var(--accent-primary)]">
                ₩14,200
              </strong>{" "}
              더 지출했어요.
            </div>
          </li>
        </ul>
      </Card>

      {/* 5. Weekly Default Template (6 cols) */}
      <Card className="p-5 lg:col-span-6">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <CalendarPlus className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              요일별 주간 기본 시간표
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              매번 반복되는 일과는 월~일 템플릿으로 저장하고, 하루·이번 주 전체를 원클릭으로 채워요.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1">
            {["월", "화", "수", "목", "금", "토", "일"].map((day, idx) => (
              <span
                key={day}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold",
                  idx < 5
                    ? "bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border-default)]",
                )}
              >
                {day}
              </span>
            ))}
          </div>
          <span className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white">
            빈 시간대만 안전 채우기
          </span>
        </div>
      </Card>

      {/* 6. Daily Reflection + CSV/JSON Export & Dark Mode (6 cols) */}
      <Card className="p-5 lg:col-span-6">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--text-primary)]">
            <Download className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              한 줄 회고 · 다크 모드 · CSV/JSON 백업
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              기분 태그와 하루 메모를 남기고, 내 기록은 언제든 엑셀 호환 CSV·JSON으로 내보내세요.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/70 px-3.5 py-2.5">
          <div className="flex items-center gap-1.5">
            {MOOD_OPTIONS.map((m) => (
              <span
                key={m.value}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
              >
                <span>{m.emoji}</span>
                <span>{m.label}</span>
              </span>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
            <span className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2 py-1 text-[var(--text-secondary)]">
              UTF-8 CSV
            </span>
            <span className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2 py-1 text-[var(--text-secondary)]">
              JSON 백업
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}
