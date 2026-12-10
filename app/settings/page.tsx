"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Copy,
  Download,
  FileJson,
  FileSpreadsheet,
  Lock,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  UserCircle2,
  Zap,
} from "lucide-react";
import {
  ACTIVITY_TYPES,
  createDefaultPresets,
  DAY_OF_WEEK_MAP,
  DAYS_OF_WEEK,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LIST,
  ROUTINE_ACTIVITY_LIST,
} from "@/constants/categories";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileEditModal } from "@/components/profile/ProfileEditModal";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { ActivityIcon, ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { formatMinutes, parseTimeToMinutes } from "@/lib/date";
import { generateId, validateTemplateSlots } from "@/lib/domain";
import {
  buildExpensesCsv,
  buildRoutinesCsv,
  downloadExportJson,
  downloadTextFile,
} from "@/lib/export";
import { cn, formatCurrency, formatDuration } from "@/lib/utils";
import type {
  DayOfWeek,
  ExpenseCategory,
  QuickPreset,
  RoutineActivityType,
  TemplateRoutineSlot,
  ThemeMode,
  WeeklyRoutineTemplate,
} from "@/types";

export default function SettingsPage() {
  const router = useRouter();
  const { user, repository, today, dataVersion, exitDemoMode, resetDemoData, logout } =
    useAppSession();
  const { mode: themeMode, setMode: setThemeMode } = useTheme();
  const { showToast } = useToast();

  // Weekly Templates state (Login-only PRD FR-05)
  const [selectedDow, setSelectedDow] = useState<DayOfWeek>("mon");
  const [templates, setTemplates] = useState<Map<DayOfWeek, WeeklyRoutineTemplate>>(new Map());
  const [slotStart, setSlotStart] = useState("09:00");
  const [slotEnd, setSlotEnd] = useState("12:00");
  const [slotType, setSlotType] = useState<RoutineActivityType>("study");
  const [slotTitle, setSlotTitle] = useState("");
  const [copyTargetDow, setCopyTargetDow] = useState<DayOfWeek>("tue");

  // Presets state (PRD FR-04.3, max 20)
  const [presets, setPresets] = useState<QuickPreset[]>([]);
  const [presetKind, setPresetKind] = useState<"expense" | "routine">("expense");
  const [presetLabel, setPresetLabel] = useState("");
  const [presetAmount, setPresetAmount] = useState("4500");
  const [presetCategory, setPresetCategory] = useState<ExpenseCategory>("cafe");
  const [presetActType, setPresetActType] = useState<RoutineActivityType>("study");
  const [presetDuration, setPresetDuration] = useState("60");

  // Export state (PRD FR-09.2)
  const [exportScope, setExportScope] = useState<"month" | "all">("month");
  const [customExportMonth, setCustomExportMonth] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Profile Edit modal state
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const exportMonth = customExportMonth ?? (today ? today.slice(0, 7) : "");

  const loadSettingsData = useCallback(async () => {
    if (!repository) return;
    const [pr, tpls] = await Promise.all([
      repository.getPresets(),
      repository.isDemo ? Promise.resolve([]) : repository.getWeeklyTemplates(),
    ]);
    setPresets(pr);
    setTemplates(new Map(tpls.map((t) => [t.dayOfWeek, t])));
  }, [repository]);

  useEffect(() => {
    if (!repository) return;
    let cancelled = false;
    Promise.all([
      repository.getPresets(),
      repository.isDemo ? Promise.resolve([]) : repository.getWeeklyTemplates(),
    ]).then(([pr, tpls]) => {
      if (cancelled) return;
      setPresets(pr);
      setTemplates(new Map(tpls.map((t) => [t.dayOfWeek, t])));
    });
    return () => {
      cancelled = true;
    };
  }, [repository, dataVersion]);

  const currentSlots = useMemo(
    () => templates.get(selectedDow)?.slots ?? [],
    [templates, selectedDow],
  );

  const saveDaySlots = useCallback(
    async (dow: DayOfWeek, nextSlots: TemplateRoutineSlot[]) => {
      if (!repository || repository.isDemo) return;
      const err = validateTemplateSlots(nextSlots);
      if (err) {
        showToast({ message: err, tone: "error" });
        return;
      }
      const sorted = [...nextSlots].sort((a, b) => a.startMinute - b.startMinute);
      await repository.saveWeeklyTemplate({
        dayOfWeek: dow,
        slots: sorted,
        updatedAt: Date.now(),
      });
      await loadSettingsData();
    },
    [repository, showToast, loadSettingsData],
  );

  const handleAddTemplateSlot = async (e: FormEvent) => {
    e.preventDefault();
    const startMinute = parseTimeToMinutes(slotStart);
    const endMinute = parseTimeToMinutes(slotEnd);
    if (endMinute <= startMinute) {
      showToast({
        message: "템플릿 블록은 단일 요일(00:00–24:00) 범위여야 합니다. 자정 이후는 다음 요일에 추가해 주세요.",
        tone: "error",
      });
      return;
    }
    const nextSlot: TemplateRoutineSlot = {
      id: generateId("slot"),
      startMinute,
      endMinute,
      activityType: slotType,
      title: slotTitle.trim() || ACTIVITY_TYPES[slotType].label,
    };
    await saveDaySlots(selectedDow, [...currentSlots, nextSlot]);
    setSlotTitle("");
    showToast({ message: "기본 시간표 블록이 추가되었습니다.", tone: "success" });
  };

  const handleDeleteTemplateSlot = async (slotId: string) => {
    await saveDaySlots(
      selectedDow,
      currentSlots.filter((s) => s.id !== slotId),
    );
    showToast({ message: "블록이 삭제되었습니다." });
  };

  const handleCopySlotsToDays = useCallback(
    async (targetDays: DayOfWeek[], label: string) => {
      if (!repository || repository.isDemo) return;
      const now = Date.now();
      for (const target of targetDays) {
        if (target === selectedDow) continue;
        await repository.saveWeeklyTemplate({
          dayOfWeek: target,
          slots: currentSlots.map((s) => ({ ...s, id: generateId("slot") })),
          updatedAt: now,
        });
      }
      await loadSettingsData();
      showToast({ message: `${label} 복사 완료!`, tone: "success" });
    },
    [repository, selectedDow, currentSlots, loadSettingsData, showToast],
  );

  // Preset handlers
  const handleAddPreset = async (e: FormEvent) => {
    e.preventDefault();
    if (!repository) return;
    if (presets.length >= 20) {
      showToast({ message: "프리셋은 최대 20개까지 등록할 수 있습니다.", tone: "error" });
      return;
    }
    if (!presetLabel.trim()) {
      showToast({ message: "프리셋 이름을 입력해 주세요.", tone: "error" });
      return;
    }
    const now = Date.now();
    const newPreset: QuickPreset =
      presetKind === "expense"
        ? {
            id: generateId("preset"),
            kind: "expense",
            label: presetLabel.trim(),
            order: presets.length,
            amount: Math.max(100, Number(presetAmount.replace(/[^\d]/g, "")) || 1000),
            expenseCategory: presetCategory,
            defaultMinute: 720,
            createdAt: now,
          }
        : {
            id: generateId("preset"),
            kind: "routine",
            label: presetLabel.trim(),
            order: presets.length,
            activityType: presetActType,
            durationMinutes: Math.max(15, Number(presetDuration) || 60),
            defaultStartMinute: 540,
            createdAt: now,
          };

    await repository.savePreset(newPreset);
    setPresetLabel("");
    await loadSettingsData();
    showToast({ message: `"${newPreset.label}" 프리셋이 추가되었습니다.`, tone: "success" });
  };

  const handleMovePreset = async (index: number, delta: -1 | 1) => {
    if (!repository) return;
    const target = index + delta;
    if (target < 0 || target >= presets.length) return;
    const copy = [...presets];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    await repository.reorderPresets(copy);
    await loadSettingsData();
  };

  const handleDeletePreset = async (id: string) => {
    if (!repository) return;
    await repository.deletePreset(id);
    await loadSettingsData();
    showToast({ message: "프리셋이 삭제되었습니다." });
  };

  const handleRestoreDefaultPresets = async () => {
    if (!repository) return;
    await repository.reorderPresets(createDefaultPresets(Date.now()));
    await loadSettingsData();
    showToast({ message: "기본 프리셋으로 복원되었습니다.", tone: "success" });
  };

  // Data Export (PRD FR-09.2)
  const handleExport = async (format: "expenses-csv" | "routines-csv" | "json") => {
    if (!repository) return;
    setExporting(true);
    try {
      const scopeMonth = exportMonth || today.slice(0, 7);
      const [routines, expenses, budgets, allPresets, allTemplates, reflections] =
        await Promise.all([
          exportScope === "month"
            ? repository.getRoutinesByMonth(scopeMonth)
            : repository.getAllRoutines(),
          exportScope === "month"
            ? repository.getExpensesByMonth(scopeMonth)
            : repository.getAllExpenses(),
          repository.getBudgets(),
          repository.getPresets(),
          repository.isDemo ? Promise.resolve([]) : repository.getWeeklyTemplates(),
          exportScope === "month"
            ? repository.getReflectionsByMonth(scopeMonth)
            : repository.getAllReflections(),
        ]);

      const suffix = exportScope === "month" ? scopeMonth : "all";

      if (format === "expenses-csv") {
        const csv = buildExpensesCsv(expenses);
        downloadTextFile(
          `time-and-pay-expenses-${suffix}.csv`,
          csv,
          "text/csv;charset=utf-8",
        );
        showToast({ message: `지출 CSV (${expenses.length}건) 다운로드됨`, tone: "success" });
      } else if (format === "routines-csv") {
        const csv = buildRoutinesCsv(routines);
        downloadTextFile(
          `time-and-pay-routines-${suffix}.csv`,
          csv,
          "text/csv;charset=utf-8",
        );
        showToast({ message: `일과 CSV (${routines.length}건) 다운로드됨`, tone: "success" });
      } else {
        downloadExportJson(
          {
            version: "1.0",
            exportedAt: new Date().toISOString(),
            scope: exportScope,
            month: exportScope === "month" ? scopeMonth : undefined,
            routines,
            expenses,
            budgets:
              exportScope === "month"
                ? budgets.filter((b) => b.month === scopeMonth)
                : budgets,
            presets: allPresets,
            weeklyTemplates: allTemplates,
            reflections,
          },
          today,
        );
        showToast({ message: "전체 구조화 JSON 백업이 다운로드되었습니다.", tone: "success" });
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* 0. User Profile Management */}
        <Card id="profile" className="scroll-mt-20 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCircle2 className="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <h1 className="text-base font-semibold text-[var(--text-primary)]">
                  내 프로필
                </h1>
                <p className="text-xs text-[var(--text-muted)]">
                  이 사이트에서 표시되는 사용자 이름과 프로필 사진을 설정합니다. (원본 Google 계정 사진에는 영향을 주지 않습니다.)
                </p>
              </div>
            </div>
            {user?.isDemo ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <Lock className="h-3 w-3" />
                로그인 전용
              </span>
            ) : null}
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 p-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-3.5">
              <UserAvatar
                photoURL={user?.photoURL}
                username={user?.username}
                size="lg"
              />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-[var(--text-primary)]">
                  {user?.username ?? "사용자"}
                </p>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {user?.isDemo
                    ? "샘플 체험 모드 (로그인 후 프로필을 저장할 수 있습니다)"
                    : (user?.email ?? "이메일 정보 없음")}
                </p>
              </div>
            </div>

            {user?.isDemo ? (
              <Button
                size="sm"
                onClick={() => {
                  exitDemoMode();
                  router.push("/");
                }}
              >
                로그인하고 설정하기
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setProfileModalOpen(true)}
              >
                <Pencil className="h-3.5 w-3.5" />
                프로필 수정
              </Button>
            )}
          </div>
        </Card>

        {/* 1. Weekly Routine Template Manager (PRD FR-05) */}
        <Card id="weekly-template" className="scroll-mt-20 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  주간 기본 타임라인 템플릿
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  월~일 요일별 기본 일과를 설정해 두면 타임라인에서 원클릭으로 불러올 수 있습니다.
                </p>
              </div>
            </div>
            {user?.isDemo ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <Lock className="h-3 w-3" />
                로그인 전용
              </span>
            ) : null}
          </div>

          {user?.isDemo ? (
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-[var(--border-dashed)] bg-[var(--bg-subtle)]/60 p-5 sm:flex-row">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  로그인 후 나만의 주간 기본 시간표를 저장·불러오기 할 수 있습니다
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  평일 일괄 복사, 주말 복사, 이번 주 전체 원클릭 적용 기능을 계정 기반으로 안전하게 보관합니다.
                </p>
              </div>
              <Button
                onClick={() => {
                  exitDemoMode();
                  router.push("/");
                }}
              >
                로그인하고 시작하기
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Day-of-week tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl bg-[var(--bg-subtle)] p-1">
                  {DAYS_OF_WEEK.map((day) => {
                    const count = templates.get(day.code)?.slots.length ?? 0;
                    const active = selectedDow === day.code;
                    return (
                      <button
                        key={day.code}
                        type="button"
                        onClick={() => setSelectedDow(day.code)}
                        className={cn(
                          "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                          active
                            ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                        )}
                      >
                        {day.shortLabel}
                        {count > 0 ? (
                          <span className="ml-1 text-[10px] text-[var(--accent-primary)]">
                            {count}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                {/* Copy Helpers */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={currentSlots.length === 0}
                    onClick={() =>
                      void handleCopySlotsToDays(
                        ["mon", "tue", "wed", "thu", "fri"],
                        "평일(월~금) 일괄",
                      )
                    }
                  >
                    <Copy className="h-3 w-3" />
                    평일 일괄 복사
                  </Button>
                  <Button
                    variant="outline"
                    size="xs"
                    disabled={currentSlots.length === 0}
                    onClick={() =>
                      void handleCopySlotsToDays(["sat", "sun"], "주말(토~일)")
                    }
                  >
                    <Copy className="h-3 w-3" />
                    주말 복사
                  </Button>
                  <div className="inline-flex items-center gap-1">
                    <select
                      aria-label="복사할 대상 요일"
                      value={copyTargetDow}
                      onChange={(e) => setCopyTargetDow(e.target.value as DayOfWeek)}
                      className="h-7 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 text-xs text-[var(--text-primary)]"
                    >
                      {DAYS_OF_WEEK.map((d) => (
                        <option key={d.code} value={d.code}>
                          {d.fullLabel}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="secondary"
                      size="xs"
                      disabled={currentSlots.length === 0 || copyTargetDow === selectedDow}
                      onClick={() =>
                        void handleCopySlotsToDays(
                          [copyTargetDow],
                          `${DAY_OF_WEEK_MAP[copyTargetDow].fullLabel}로`,
                        )
                      }
                    >
                      복사
                    </Button>
                  </div>
                </div>
              </div>

              {/* Add slot form */}
              <form
                onSubmit={handleAddTemplateSlot}
                className="grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 sm:grid-cols-12"
              >
                <input
                  type="time"
                  value={slotStart}
                  onChange={(e) => setSlotStart(e.target.value)}
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs tabular-nums sm:col-span-2"
                />
                <input
                  type="time"
                  value={slotEnd}
                  onChange={(e) => setSlotEnd(e.target.value)}
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs tabular-nums sm:col-span-2"
                />
                <select
                  value={slotType}
                  onChange={(e) => setSlotType(e.target.value as RoutineActivityType)}
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs sm:col-span-2"
                >
                  {ROUTINE_ACTIVITY_LIST.map((act) => (
                    <option key={act} value={act}>
                      {ACTIVITY_TYPES[act].label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={40}
                  value={slotTitle}
                  onChange={(e) => setSlotTitle(e.target.value)}
                  placeholder="제목 (예: 오전 집중 학업)"
                  className="col-span-2 h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs sm:col-span-4"
                />
                <Button type="submit" size="sm" className="col-span-2 h-9 sm:col-span-2">
                  <Plus className="h-3.5 w-3.5" />
                  추가
                </Button>
              </form>

              {/* Current Day Slots */}
              {currentSlots.length === 0 ? (
                <p className="rounded-xl border border-dashed border-[var(--border-dashed)] py-6 text-center text-xs text-[var(--text-muted)]">
                  {DAY_OF_WEEK_MAP[selectedDow].fullLabel} 기본 시간표가 비어 있습니다.
                </p>
              ) : (
                <div className="space-y-2">
                  {currentSlots.map((slot) => {
                    const meta = ACTIVITY_TYPES[slot.activityType];
                    return (
                      <div
                        key={slot.id}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                        style={{
                          backgroundColor: meta.bgVar,
                          color: meta.fgVar,
                          borderLeft: `3px solid ${meta.fgVar}`,
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <ActivityIcon type={slot.activityType} className="h-3.5 w-3.5" />
                          <span className="font-semibold">{slot.title}</span>
                          <span className="tabular-nums opacity-85">
                            {formatMinutes(slot.startMinute)}–{formatMinutes(slot.endMinute)} (
                            {formatDuration(slot.endMinute - slot.startMinute)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteTemplateSlot(slot.id)}
                          aria-label="블록 삭제"
                          className="rounded-lg p-1 hover:bg-black/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Card>

        {/* 2. Quick Presets Manager (PRD FR-04.3) */}
        <Card id="presets" className="scroll-mt-20 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  빠른 입력 프리셋 관리 ({presets.length}/20)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  자주 쓰는 지출·일과를 등록하고 순서를 정렬하세요.
                </p>
              </div>
            </div>
            <Button variant="ghost" size="xs" onClick={handleRestoreDefaultPresets}>
              <RotateCcw className="h-3.5 w-3.5" />
              기본 프리셋 복원
            </Button>
          </div>

          {/* Add Preset Form */}
          <form
            onSubmit={handleAddPreset}
            className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-[var(--bg-subtle)] p-3 sm:grid-cols-12"
          >
            <select
              value={presetKind}
              onChange={(e) => setPresetKind(e.target.value as "expense" | "routine")}
              className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs sm:col-span-2"
            >
              <option value="expense">지출 프리셋</option>
              <option value="routine">일과 프리셋</option>
            </select>

            <input
              type="text"
              maxLength={30}
              required
              value={presetLabel}
              onChange={(e) => setPresetLabel(e.target.value)}
              placeholder={presetKind === "expense" ? "예: 단골 카페 라떼" : "예: 영어 회화"}
              className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs sm:col-span-4"
            />

            {presetKind === "expense" ? (
              <>
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={presetAmount}
                  onChange={(e) => setPresetAmount(e.target.value)}
                  placeholder="금액"
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-right text-xs tabular-nums sm:col-span-2"
                />
                <select
                  value={presetCategory}
                  onChange={(e) => setPresetCategory(e.target.value as ExpenseCategory)}
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs sm:col-span-2"
                >
                  {EXPENSE_CATEGORY_LIST.map((c) => (
                    <option key={c} value={c}>
                      {EXPENSE_CATEGORIES[c].label}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <select
                  value={presetActType}
                  onChange={(e) => setPresetActType(e.target.value as RoutineActivityType)}
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs sm:col-span-2"
                >
                  {ROUTINE_ACTIVITY_LIST.map((a) => (
                    <option key={a} value={a}>
                      {ACTIVITY_TYPES[a].label}
                    </option>
                  ))}
                </select>
                <select
                  value={presetDuration}
                  onChange={(e) => setPresetDuration(e.target.value)}
                  className="h-9 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2 text-xs sm:col-span-2"
                >
                  {[30, 45, 60, 90, 120, 180].map((m) => (
                    <option key={m} value={m}>
                      {formatDuration(m)}
                    </option>
                  ))}
                </select>
              </>
            )}

            <Button type="submit" size="sm" className="col-span-2 h-9 sm:col-span-2">
              <Plus className="h-3.5 w-3.5" />
              추가
            </Button>
          </form>

          {/* Preset List */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {presets.map((preset, idx) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                      preset.kind === "expense"
                        ? "bg-[var(--pin-bg)] text-[var(--pin-text)]"
                        : "bg-[var(--bg-subtle)] text-[var(--accent-primary)]",
                    )}
                  >
                    {preset.kind === "expense" && preset.expenseCategory ? (
                      <ExpenseCategoryIcon category={preset.expenseCategory} className="h-3.5 w-3.5" />
                    ) : preset.activityType ? (
                      <ActivityIcon type={preset.activityType} className="h-3.5 w-3.5" />
                    ) : null}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[var(--text-primary)]">
                      {preset.label}
                    </p>
                    <p className="tabular-nums text-[var(--text-muted)]">
                      {preset.kind === "expense"
                        ? `${EXPENSE_CATEGORIES[preset.expenseCategory ?? "etc"].label} · ${formatCurrency(preset.amount ?? 0)}`
                        : `${ACTIVITY_TYPES[preset.activityType ?? "study"].label} · ${formatDuration(preset.durationMinutes ?? 60)}`}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    aria-label="위로 이동"
                    onClick={() => void handleMovePreset(idx, -1)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === presets.length - 1}
                    aria-label="아래로 이동"
                    onClick={() => void handleMovePreset(idx, 1)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="프리셋 삭제"
                    onClick={() => void handleDeletePreset(preset.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Bottom 2-Column Bento: Theme & Data Export + Account */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* 3. Theme Mode (PRD FR-09.1) */}
          <Card id="theme" className="p-5 lg:col-span-5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              화면 테마 설정
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)]">
              설정은 브라우저에 즉시 저장되어 재접속 시 깜빡임 없이 유지됩니다.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(
                [
                  { id: "light", label: "라이트", icon: Sun },
                  { id: "dark", label: "다크", icon: Moon },
                  { id: "system", label: "시스템", icon: Monitor },
                ] as Array<{ id: ThemeMode; label: string; icon: typeof Sun }>
              ).map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setThemeMode(opt.id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-1.5 rounded-xl border py-3 text-xs font-medium transition-all cursor-pointer",
                      active
                        ? "border-[var(--accent-primary)] bg-blue-50/70 text-[var(--accent-primary)] font-semibold dark:bg-blue-950/40"
                        : "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Account Section */}
            <div className="mt-6 border-t border-[var(--border-default)] pt-4">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                계정 · 세션 관리
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {user?.isDemo
                  ? "현재 샘플 체험 모드(브라우저 LocalStorage)로 이용 중입니다."
                  : `${user?.username} (${user?.email}) 로그인됨`}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {user?.isDemo ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await resetDemoData();
                        showToast({ message: "샘플 데이터가 초기화되었습니다.", tone: "success" });
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      샘플 초기화
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        exitDemoMode();
                        router.push("/");
                      }}
                    >
                      로그인으로 전환
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setProfileModalOpen(true)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      프로필 수정
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await logout();
                        router.replace("/");
                      }}
                      className="text-red-500 hover:text-red-600"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      로그아웃
                    </Button>
                  </>
                )}
              </div>
            </div>
          </Card>

          {/* 4. CSV & JSON Data Export (PRD FR-09.2) */}
          <Card id="export" className="scroll-mt-20 p-5 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Download className="h-5 w-5 text-[var(--accent-primary)]" />
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  데이터 내보내기 (CSV / JSON)
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  CSV는 Microsoft Excel 한글 깨짐 방지를 위해 UTF-8 BOM 및 RFC 4180 이스케이프를 적용합니다.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[var(--bg-subtle)] p-3 text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">내보내기 범위</span>
              <div className="inline-flex rounded-lg bg-[var(--bg-card)] p-0.5">
                <button
                  type="button"
                  onClick={() => setExportScope("month")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium cursor-pointer",
                    exportScope === "month"
                      ? "bg-[var(--accent-primary)] text-white"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  선택한 월
                </button>
                <button
                  type="button"
                  onClick={() => setExportScope("all")}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium cursor-pointer",
                    exportScope === "all"
                      ? "bg-[var(--accent-primary)] text-white"
                      : "text-[var(--text-secondary)]",
                  )}
                >
                  전체 기간
                </button>
              </div>

              {exportScope === "month" ? (
                <input
                  type="month"
                  value={exportMonth}
                  onChange={(e) => setCustomExportMonth(e.target.value)}
                  className="h-8 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs tabular-nums text-[var(--text-primary)]"
                />
              ) : null}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => void handleExport("expenses-csv")}
                className="h-auto flex-col items-start gap-1 p-3.5 text-left"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  지출 내역 CSV
                </span>
                <span className="text-[11px] font-normal text-[var(--text-muted)]">
                  시각·금액·카테고리·연결 활동
                </span>
              </Button>

              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => void handleExport("routines-csv")}
                className="h-auto flex-col items-start gap-1 p-3.5 text-left"
              >
                <FileSpreadsheet className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  일과 내역 CSV
                </span>
                <span className="text-[11px] font-normal text-[var(--text-muted)]">
                  시작·종료·소요 분·유형·메모
                </span>
              </Button>

              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => void handleExport("json")}
                className="h-auto flex-col items-start gap-1 p-3.5 text-left"
              >
                <FileJson className="h-4 w-4 text-amber-500" />
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  전체 JSON 백업
                </span>
                <span className="text-[11px] font-normal text-[var(--text-muted)]">
                  일과·지출·예산·프리셋·회고
                </span>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ProfileEditModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </AppShell>
  );
}
