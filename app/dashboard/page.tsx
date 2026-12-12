"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { ACTIVITY_TYPES } from "@/constants/categories";
import { ApplyTemplateModal } from "@/components/dashboard/ApplyTemplateModal";
import { BudgetPacemakerBox } from "@/components/dashboard/BudgetPacemakerBox";
import { DailyReflectionCard } from "@/components/dashboard/DailyReflectionCard";
import {
  EntryFormPanel,
  type EntryFormInitialState,
  type EntryFormPanelHandle,
} from "@/components/dashboard/EntryFormPanel";
import { QuickPresetsCard } from "@/components/dashboard/QuickPresetsCard";
import { Timeline24h } from "@/components/dashboard/Timeline24h";
import { SpendingInsightsCard } from "@/components/insights/SpendingInsightsCard";
import { AppShell } from "@/components/layout/AppShell";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import {
  addDays,
  formatMinutes,
  getCurrentMinuteOfDay,
  getDayOfWeek,
  getDayOfWeekFullKorean,
  getWeekDatesMonToSun,
  isValidYMD,
  snapMinutes,
} from "@/lib/date";
import {
  calculateDailyBudgetPace,
  detectDailyPaceThresholdCross,
  findOverlappingBlock,
  formatConflictMessage,
  generateId,
  matchExpenseActivity,
  planRoutineSegments,
  recalculateAutoMatchedExpenses,
  resolveEffectiveBudget,
  type PaceThresholdEvent,
} from "@/lib/domain";
import { generateSpendingInsights } from "@/lib/insights";
import { formatCurrency, formatDuration } from "@/lib/utils";
import type {
  ActivityType,
  DailyReflection,
  ExpenseCategory,
  ExpensePin,
  MonthlyBudget,
  QuickPreset,
  ReflectionMood,
  RoutineActivityType,
  RoutineBlock,
  WeeklyRoutineTemplate,
} from "@/types";

function formatPaceThresholdNotice(event: PaceThresholdEvent): {
  suffix: string;
  tone: "warning" | "error";
} | null {
  if (!event) return null;
  if (event.kind === "exceeded") {
    const detail =
      event.exceededAmount > 0
        ? `오늘 한도 초과 (+${formatCurrency(event.exceededAmount)})`
        : "오늘 권장 한도 100% 도달";
    return { suffix: ` · ${detail}`, tone: "error" };
  }
  return {
    suffix: ` · 오늘 한도 임박 (${event.percentage}%, ${formatCurrency(event.remainingAmount)} 남음)`,
    tone: "warning",
  };
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, repository, today, dataVersion, exitDemoMode } = useAppSession();
  const { showToast } = useToast();

  const queryDate = searchParams.get("date");
  const selectedDate = isValidYMD(queryDate) ? queryDate : today;

  const [routines, setRoutines] = useState<RoutineBlock[]>([]);
  const [expenses, setExpenses] = useState<ExpensePin[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<ExpensePin[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [presets, setPresets] = useState<QuickPreset[]>([]);
  const [reflection, setReflection] = useState<DailyReflection | null>(null);
  const [monthReflections, setMonthReflections] = useState<DailyReflection[]>([]);
  const [templates, setTemplates] = useState<WeeklyRoutineTemplate[]>([]);

  const selectedMonth = selectedDate ? selectedDate.slice(0, 7) : "";
  const reflectionDates = useMemo(
    () => new Set(monthReflections.map((r) => r.date)),
    [monthReflections],
  );
  const spendingInsights = useMemo(
    () =>
      generateSpendingInsights({
        month: selectedMonth,
        today,
        expenses: monthExpenses,
        reflections: monthReflections,
        maxItems: 3,
      }),
    [selectedMonth, today, monthExpenses, monthReflections],
  );
  const { budget: effectiveBudget, isInherited: isInheritedBudget } = useMemo(
    () => resolveEffectiveBudget(selectedMonth, budgets),
    [selectedMonth, budgets],
  );

  const [formState, setFormState] = useState<EntryFormInitialState>({
    tab: "expense",
    defaultMinute: 720,
  });
  const [formKey, setFormKey] = useState(0);
  const desktopFormRef = useRef<EntryFormPanelHandle>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);

  const resetFormState = useCallback((next: EntryFormInitialState) => {
    setFormState(next);
    setFormKey((k) => k + 1);
  }, []);

  const loadDayData = useCallback(async () => {
    if (!repository || !selectedDate) return;
    const month = selectedDate.slice(0, 7);
    const [rt, ex, monthEx, allBudgets, pr, ref, monthRefs, tpls] = await Promise.all([
      repository.getRoutinesByDate(selectedDate),
      repository.getExpensesByDate(selectedDate),
      repository.getExpensesByMonth(month),
      repository.getBudgets(),
      repository.getPresets(),
      repository.getReflectionByDate(selectedDate),
      repository.getReflectionsByMonth(month),
      repository.isDemo ? Promise.resolve([]) : repository.getWeeklyTemplates(),
    ]);
    setRoutines(rt);
    setExpenses(ex);
    setMonthExpenses(monthEx);
    setBudgets(allBudgets);
    setPresets(pr);
    setReflection(ref);
    setMonthReflections(monthRefs);
    setTemplates(tpls);
  }, [repository, selectedDate]);

  useEffect(() => {
    if (!repository || !selectedDate) return;
    let cancelled = false;
    const month = selectedDate.slice(0, 7);
    Promise.all([
      repository.getRoutinesByDate(selectedDate),
      repository.getExpensesByDate(selectedDate),
      repository.getExpensesByMonth(month),
      repository.getBudgets(),
      repository.getPresets(),
      repository.getReflectionByDate(selectedDate),
      repository.getReflectionsByMonth(month),
      repository.isDemo ? Promise.resolve([]) : repository.getWeeklyTemplates(),
    ]).then(([rt, ex, monthEx, allBudgets, pr, ref, monthRefs, tpls]) => {
      if (cancelled) return;
      setRoutines(rt);
      setExpenses(ex);
      setMonthExpenses(monthEx);
      setBudgets(allBudgets);
      setPresets(pr);
      setReflection(ref);
      setMonthReflections(monthRefs);
      setTemplates(tpls);
    });
    return () => {
      cancelled = true;
    };
  }, [repository, selectedDate, dataVersion]);

  const handleDateChange = useCallback(
    (nextDate: string) => {
      router.replace(`/dashboard?date=${nextDate}`, { scroll: false });
      resetFormState({ tab: "expense", defaultMinute: 720 });
    },
    [router, resetFormState],
  );

  // Helper: sync auto-matched expenses for a specific date after routine changes
  const syncExpensesForDate = useCallback(
    async (targetDate: string) => {
      if (!repository) return;
      const [dayRoutines, dayExpenses] = await Promise.all([
        repository.getRoutinesByDate(targetDate),
        repository.getExpensesByDate(targetDate),
      ]);
      const changed = recalculateAutoMatchedExpenses(dayRoutines, dayExpenses, Date.now());
      if (changed.length > 0) {
        await repository.upsertExpenses(changed);
      }
    },
    [repository],
  );

  // Summary metrics (DESIGN.md 4.3: 3-split mini indicators)
  const summary = useMemo(() => {
    const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
    const totalRoutineMinutes = routines.reduce(
      (sum, r) => sum + (r.endMinute - r.startMinute),
      0,
    );
    const linkedSpent = expenses
      .filter((e) => e.linkedActivityType !== "unassigned")
      .reduce((sum, e) => sum + e.amount, 0);
    const linkedRatio = totalSpent > 0 ? Math.round((linkedSpent / totalSpent) * 100) : 0;
    return {
      totalSpent,
      totalRoutineMinutes,
      linkedRatio,
      expenseCount: expenses.length,
    };
  }, [routines, expenses]);

  // Daily budget pace gauge (today fixed limit vs past/future monthly daily average)
  const dailyBudgetPace = useMemo(
    () =>
      calculateDailyBudgetPace({
        totalBudget: effectiveBudget?.totalBudget,
        daySpent: summary.totalSpent,
        monthExpenses,
        selectedDate,
        todayStr: today,
      }),
    [effectiveBudget, summary.totalSpent, monthExpenses, selectedDate, today],
  );

  // Detect 80% / 100% threshold entry when adding a new expense on today's date
  const evaluateTodayPaceCross = useCallback(
    async (targetDate: string, addedAmount: number): Promise<PaceThresholdEvent> => {
      if (!repository || !today || targetDate !== today) return null;
      const todayMonth = today.slice(0, 7);

      let prevDaySpent: number;
      let targetMonthExpenses: ExpensePin[];
      let targetTotalBudget: number | undefined;

      if (selectedDate === today) {
        prevDaySpent = summary.totalSpent;
        targetMonthExpenses = monthExpenses;
        targetTotalBudget = effectiveBudget?.totalBudget;
      } else {
        targetMonthExpenses =
          todayMonth === selectedMonth
            ? monthExpenses
            : await repository.getExpensesByMonth(todayMonth);
        prevDaySpent = targetMonthExpenses
          .filter((e) => e.date === today)
          .reduce((sum, e) => sum + e.amount, 0);
        targetTotalBudget = resolveEffectiveBudget(todayMonth, budgets).budget?.totalBudget;
      }

      const prevPace = calculateDailyBudgetPace({
        totalBudget: targetTotalBudget,
        daySpent: prevDaySpent,
        monthExpenses: targetMonthExpenses,
        selectedDate: today,
        todayStr: today,
      });
      const nextPace = calculateDailyBudgetPace({
        totalBudget: targetTotalBudget,
        daySpent: prevDaySpent + addedAmount,
        monthExpenses: targetMonthExpenses,
        selectedDate: today,
        todayStr: today,
      });

      return detectDailyPaceThresholdCross(prevPace, nextPace);
    },
    [
      repository,
      today,
      selectedDate,
      selectedMonth,
      summary.totalSpent,
      monthExpenses,
      budgets,
      effectiveBudget,
    ],
  );

  // Save Routine (create or update, overlap validation + midnight auto-split)
  const handleSaveRoutine = useCallback(
    async (payload: {
      id?: string;
      date: string;
      startMinute: number;
      endMinute: number;
      isNextDay: boolean;
      activityType: RoutineActivityType;
      title: string;
      memo?: string;
    }): Promise<boolean> => {
      if (!repository) return false;
      const now = Date.now();

      if (payload.id) {
        // Editing existing single block
        if (payload.endMinute <= payload.startMinute) {
          showToast({
            message: "종료 시각은 시작 시각보다 늦어야 합니다.",
            tone: "error",
          });
          return false;
        }
        const dayExisting = await repository.getRoutinesByDate(payload.date);
        const conflict = findOverlappingBlock(
          payload.startMinute,
          payload.endMinute,
          dayExisting,
          payload.id,
        );
        if (conflict) {
          showToast({ message: formatConflictMessage(conflict), tone: "error" });
          return false;
        }
        const prev = dayExisting.find((r) => r.id === payload.id);
        const updated: RoutineBlock = {
          id: payload.id,
          date: payload.date,
          startMinute: payload.startMinute,
          endMinute: payload.endMinute,
          activityType: payload.activityType,
          title: payload.title,
          memo: payload.memo,
          splitGroupId: prev?.splitGroupId,
          createdAt: prev?.createdAt ?? now,
          updatedAt: now,
        };
        await repository.upsertRoutines([updated]);
        await syncExpensesForDate(payload.date);
        await loadDayData();
        resetFormState({ tab: "expense", defaultMinute: 720 });
        setMobileSheetOpen(false);
        showToast({ message: `"${updated.title}" 일과가 수정되었습니다.`, tone: "success" });
        return true;
      }

      // Creating new routine (supports midnight split across D and D+1)
      const plan = planRoutineSegments({
        date: payload.date,
        startMinute: payload.startMinute,
        endMinute: payload.endMinute,
        isNextDay: payload.isNextDay,
      });

      // Validate all target segments before saving
      for (const seg of plan.segments) {
        const segExisting = await repository.getRoutinesByDate(seg.date);
        const conflict = findOverlappingBlock(seg.startMinute, seg.endMinute, segExisting);
        if (conflict) {
          const dayNote = seg.date !== payload.date ? `익일(${seg.date}) ` : "";
          showToast({
            message: `${dayNote}${formatConflictMessage(conflict)}`,
            tone: "error",
          });
          return false;
        }
      }

      const splitGroupId = plan.isSplit ? generateId("split") : undefined;
      const newBlocks: RoutineBlock[] = plan.segments.map((seg) => ({
        id: generateId("rt"),
        date: seg.date,
        startMinute: seg.startMinute,
        endMinute: seg.endMinute,
        activityType: payload.activityType,
        title: payload.title,
        memo: payload.memo,
        splitGroupId,
        createdAt: now,
        updatedAt: now,
      }));

      await repository.upsertRoutines(newBlocks);
      for (const seg of plan.segments) {
        await syncExpensesForDate(seg.date);
      }
      await loadDayData();
      setMobileSheetOpen(false);

      showToast({
        message: plan.isSplit
          ? `"${payload.title}" 자정 분할(2개 블록) 등록됨`
          : `"${payload.title}" 일과 등록됨`,
        tone: "success",
      });
      return true;
    },
    [repository, syncExpensesForDate, loadDayData, resetFormState, showToast],
  );

  // Delete Routine (handles splitGroupId optional linked deletion)
  const handleDeleteRoutine = useCallback(
    async (routine: RoutineBlock, deleteLinkedSplit: boolean) => {
      if (!repository) return;
      const idsToDelete = [routine.id];
      const datesToSync = new Set<string>([routine.date]);

      if (deleteLinkedSplit && routine.splitGroupId) {
        const neighbors = [addDays(routine.date, -1), addDays(routine.date, 1)];
        for (const d of neighbors) {
          const list = await repository.getRoutinesByDate(d);
          for (const item of list) {
            if (item.splitGroupId === routine.splitGroupId && item.id !== routine.id) {
              idsToDelete.push(item.id);
              datesToSync.add(d);
            }
          }
        }
      }

      await repository.deleteRoutines(idsToDelete);
      for (const d of datesToSync) {
        await syncExpensesForDate(d);
      }
      await loadDayData();
      resetFormState({ tab: "expense", defaultMinute: 720 });
      setMobileSheetOpen(false);
      showToast({ message: `"${routine.title}" 일과가 삭제되었습니다.` });
    },
    [repository, syncExpensesForDate, loadDayData, resetFormState, showToast],
  );

  // Drag & Drop routine resize / move
  const handleRoutineChangeRange = useCallback(
    async (routine: RoutineBlock, newStart: number, newEnd: number) => {
      if (!repository) return;
      const conflict = findOverlappingBlock(newStart, newEnd, routines, routine.id);
      if (conflict) {
        showToast({ message: formatConflictMessage(conflict), tone: "error" });
        return;
      }
      const updated: RoutineBlock = {
        ...routine,
        startMinute: newStart,
        endMinute: newEnd,
        updatedAt: Date.now(),
      };
      await repository.upsertRoutines([updated]);
      await syncExpensesForDate(routine.date);
      await loadDayData();
      showToast({
        message: `"${routine.title}" ${formatMinutes(newStart)}–${formatMinutes(newEnd)} 변경됨`,
      });
    },
    [repository, routines, syncExpensesForDate, loadDayData, showToast],
  );

  // Save Expense (create or update)
  const handleSaveExpense = useCallback(
    async (payload: {
      id?: string;
      date: string;
      minute: number;
      title: string;
      amount: number;
      expenseCategory: ExpenseCategory;
      linkedActivityType: ActivityType;
      isActivityOverridden: boolean;
      memo?: string;
    }): Promise<boolean> => {
      if (!repository) return false;
      const now = Date.now();
      let linkedActivityType = payload.linkedActivityType;

      // If target date differs from currently loaded date and not overridden, match against target date routines
      if (!payload.isActivityOverridden && payload.date !== selectedDate) {
        const targetRoutines = await repository.getRoutinesByDate(payload.date);
        linkedActivityType = matchExpenseActivity(payload.minute, targetRoutines).activityType;
      }

      const existing = payload.id ? expenses.find((e) => e.id === payload.id) : undefined;
      const item: ExpensePin = {
        id: payload.id ?? generateId("exp"),
        date: payload.date,
        minute: payload.minute,
        title: payload.title,
        amount: payload.amount,
        expenseCategory: payload.expenseCategory,
        linkedActivityType,
        isActivityOverridden: payload.isActivityOverridden,
        memo: payload.memo,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      const thresholdEvent = !payload.id
        ? await evaluateTodayPaceCross(payload.date, payload.amount)
        : null;
      const paceNotice = formatPaceThresholdNotice(thresholdEvent);

      await repository.upsertExpenses([item]);
      await loadDayData();
      resetFormState({ tab: "expense", defaultMinute: 720 });
      setMobileSheetOpen(false);
      showToast({
        message: payload.id
          ? `"${item.title}" 지출이 수정되었습니다.`
          : `"${item.title}" (${formatCurrency(item.amount)}) 등록됨${paceNotice?.suffix ?? ""}`,
        tone: paceNotice?.tone ?? "success",
      });
      return true;
    },
    [
      repository,
      selectedDate,
      expenses,
      evaluateTodayPaceCross,
      loadDayData,
      resetFormState,
      showToast,
    ],
  );

  // Delete Expense
  const handleDeleteExpense = useCallback(
    async (expense: ExpensePin) => {
      if (!repository) return;
      await repository.deleteExpenses([expense.id]);
      await loadDayData();
      resetFormState({ tab: "expense", defaultMinute: 720 });
      setMobileSheetOpen(false);
      showToast({ message: `"${expense.title}" 지출이 삭제되었습니다.` });
    },
    [repository, loadDayData, resetFormState, showToast],
  );

  // Drag & Drop expense pin time move
  const handleExpenseMoveMinute = useCallback(
    async (expense: ExpensePin, newMinute: number) => {
      if (!repository) return;
      const auto = matchExpenseActivity(newMinute, routines);
      const nextActivity = expense.isActivityOverridden
        ? expense.linkedActivityType
        : auto.activityType;

      const updated: ExpensePin = {
        ...expense,
        minute: newMinute,
        linkedActivityType: nextActivity,
        updatedAt: Date.now(),
      };
      await repository.upsertExpenses([updated]);
      await loadDayData();
      showToast({
        message: `"${expense.title}" ${formatMinutes(newMinute)} 이동 · ${ACTIVITY_TYPES[nextActivity].label}`,
      });
    },
    [repository, routines, loadDayData, showToast],
  );

  // 1-Click Quick Preset Registration + 5s Undo (PRD FR-04.3)
  const handleTriggerPreset = useCallback(
    async (preset: QuickPreset) => {
      if (!repository || !selectedDate) return;
      const isViewingToday = selectedDate === today;
      const now = Date.now();

      if (preset.kind === "expense") {
        const minute = isViewingToday
          ? getCurrentMinuteOfDay()
          : (preset.defaultMinute ?? 720);
        const { activityType } = matchExpenseActivity(minute, routines);
        const created: ExpensePin = {
          id: generateId("exp"),
          date: selectedDate,
          minute,
          title: preset.label,
          amount: preset.amount ?? 1000,
          expenseCategory: preset.expenseCategory ?? "etc",
          linkedActivityType: activityType,
          isActivityOverridden: false,
          createdAt: now,
          updatedAt: now,
        };
        const thresholdEvent = isViewingToday
          ? await evaluateTodayPaceCross(selectedDate, created.amount)
          : null;
        const paceNotice = formatPaceThresholdNotice(thresholdEvent);

        await repository.upsertExpenses([created]);
        await loadDayData();
        showToast({
          message: `[${created.title}] ${formatCurrency(created.amount)} 등록됨${paceNotice?.suffix ?? ""}`,
          tone: paceNotice?.tone ?? "success",
          action: {
            label: "되돌리기",
            onClick: async () => {
              await repository.deleteExpenses([created.id]);
              await loadDayData();
            },
          },
          secondaryAction: {
            label: "수정",
            onClick: () => {
              resetFormState({ tab: "expense", editingExpense: created });
              if (window.innerWidth < 1024) setMobileSheetOpen(true);
            },
          },
        });
      } else {
        const duration = preset.durationMinutes ?? 60;
        const startMinute = isViewingToday
          ? Math.min(1440 - duration, snapMinutes(getCurrentMinuteOfDay(), 15, "floor"))
          : (preset.defaultStartMinute ?? 540);
        const endMinute = Math.min(1440, startMinute + duration);
        const conflict = findOverlappingBlock(startMinute, endMinute, routines);

        if (conflict) {
          resetFormState({
            tab: "routine",
            defaultMinute: startMinute,
            prefillRoutine: {
              activityType: preset.activityType ?? "study",
              title: preset.label,
              durationMinutes: duration,
            },
            notice: `시간이 겹칩니다(${formatConflictMessage(conflict)}). 시작 시각을 조정해 주세요.`,
          });
          if (window.innerWidth < 1024) setMobileSheetOpen(true);
          return;
        }

        const created: RoutineBlock = {
          id: generateId("rt"),
          date: selectedDate,
          startMinute,
          endMinute,
          activityType: preset.activityType ?? "study",
          title: preset.label,
          createdAt: now,
          updatedAt: now,
        };
        await repository.upsertRoutines([created]);
        await syncExpensesForDate(selectedDate);
        await loadDayData();
        showToast({
          message: `[${created.title}] ${formatMinutes(startMinute)}–${formatMinutes(endMinute)} 등록됨`,
          tone: "success",
          action: {
            label: "되돌리기",
            onClick: async () => {
              await repository.deleteRoutines([created.id]);
              await syncExpensesForDate(selectedDate);
              await loadDayData();
            },
          },
          secondaryAction: {
            label: "수정",
            onClick: () => {
              resetFormState({ tab: "routine", editingRoutine: created });
              if (window.innerWidth < 1024) setMobileSheetOpen(true);
            },
          },
        });
      }
    },
    [
      repository,
      selectedDate,
      today,
      routines,
      evaluateTodayPaceCross,
      loadDayData,
      syncExpensesForDate,
      resetFormState,
      showToast,
    ],
  );

  // Daily Reflection save/delete
  const handleSaveReflection = useCallback(
    async (content: string, mood?: ReflectionMood) => {
      if (!repository || !selectedDate) return;
      await repository.saveReflection({
        date: selectedDate,
        content,
        mood,
        updatedAt: Date.now(),
      });
      await loadDayData();
    },
    [repository, selectedDate, loadDayData],
  );

  const handleDeleteReflection = useCallback(async () => {
    if (!repository || !selectedDate) return;
    await repository.deleteReflection(selectedDate);
    await loadDayData();
    showToast({ message: "오늘의 한 줄 회고가 삭제되었습니다." });
  }, [repository, selectedDate, loadDayData, showToast]);

  // Apply Weekly Template (PRD FR-05.3: day/week, fill-empty/overwrite, Undo)
  const handleApplyTemplate = useCallback(
    async ({
      scope,
      mode,
    }: {
      scope: "day" | "week";
      mode: "fill-empty" | "overwrite";
    }) => {
      if (!repository || repository.isDemo || !selectedDate) return;

      const targets =
        scope === "day"
          ? [{ date: selectedDate, dayOfWeek: getDayOfWeek(selectedDate) }]
          : getWeekDatesMonToSun(selectedDate);

      const templateMap = new Map(templates.map((t) => [t.dayOfWeek, t]));
      const now = Date.now();
      const addedIds: string[] = [];
      const removedSnapshots: RoutineBlock[] = [];
      const touchedDates: string[] = [];

      for (const target of targets) {
        const tpl = templateMap.get(target.dayOfWeek);
        if (!tpl || tpl.slots.length === 0) continue;

        const existing = await repository.getRoutinesByDate(target.date);
        const toInsert: RoutineBlock[] = [];

        if (mode === "overwrite") {
          if (existing.length > 0) {
            removedSnapshots.push(...existing);
            await repository.deleteRoutines(existing.map((r) => r.id));
          }
          for (const slot of tpl.slots) {
            toInsert.push({
              id: generateId("rt"),
              date: target.date,
              startMinute: slot.startMinute,
              endMinute: slot.endMinute,
              activityType: slot.activityType,
              title: slot.title,
              memo: slot.memo,
              createdAt: now,
              updatedAt: now,
            });
          }
        } else {
          // fill-empty: keep existing, add only non-overlapping template slots
          for (const slot of tpl.slots) {
            const conflict = findOverlappingBlock(
              slot.startMinute,
              slot.endMinute,
              existing,
            );
            if (!conflict) {
              toInsert.push({
                id: generateId("rt"),
                date: target.date,
                startMinute: slot.startMinute,
                endMinute: slot.endMinute,
                activityType: slot.activityType,
                title: slot.title,
                memo: slot.memo,
                createdAt: now,
                updatedAt: now,
              });
            }
          }
        }

        if (toInsert.length > 0 || mode === "overwrite") {
          await repository.upsertRoutines(toInsert);
          addedIds.push(...toInsert.map((b) => b.id));
          touchedDates.push(target.date);
          await syncExpensesForDate(target.date);
        }
      }

      await loadDayData();
      const label =
        scope === "day" ? getDayOfWeekFullKorean(selectedDate) : "이번 주 전체";

      showToast({
        message: `${label} 기본 시간표 ${addedIds.length}개 블록 적용됨`,
        tone: "success",
        action: {
          label: "되돌리기",
          onClick: async () => {
            if (addedIds.length > 0) await repository.deleteRoutines(addedIds);
            if (removedSnapshots.length > 0) await repository.upsertRoutines(removedSnapshots);
            for (const d of touchedDates) {
              await syncExpensesForDate(d);
            }
            await loadDayData();
          },
        },
      });
    },
    [repository, selectedDate, templates, syncExpensesForDate, loadDayData, showToast],
  );

  // Save current day routines as weekly template for that day of week (PRD FR-05.2)
  const handleSaveDayAsTemplate = useCallback(async () => {
    if (!repository || repository.isDemo || !selectedDate || routines.length === 0) return;
    const dow = getDayOfWeek(selectedDate);
    await repository.saveWeeklyTemplate({
      dayOfWeek: dow,
      slots: routines.map((r) => ({
        id: generateId("slot"),
        startMinute: r.startMinute,
        endMinute: r.endMinute,
        activityType: r.activityType,
        title: r.title,
        memo: r.memo,
      })),
      updatedAt: Date.now(),
    });
    await loadDayData();
    showToast({
      message: `${getDayOfWeekFullKorean(selectedDate)} 기본 시간표로 저장되었습니다.`,
      tone: "success",
    });
  }, [repository, selectedDate, routines, loadDayData, showToast]);

  return (
    <AppShell
      dateNav={
        selectedDate
          ? {
              mode: "day",
              value: selectedDate,
              onChange: handleDateChange,
              reflectionDates,
            }
          : undefined
      }
    >
      {/* Mobile Quick Presets Strip (DESIGN.md 4.5) */}
      <div className="mb-3.5 lg:hidden">
        <QuickPresetsCard presets={presets} onTrigger={handleTriggerPreset} variant="strip" />
      </div>

      {/* Desktop 2-Column Bento Workspace (DESIGN.md 4.3: 7 / 5 cols, gap-5) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:items-start lg:gap-5">
        {/* Left Column: 24h Timeline + Daily Reflection */}
        <div className="space-y-3.5 lg:col-span-7 lg:space-y-5">
          <Timeline24h
            date={selectedDate}
            today={today}
            isDemo={Boolean(user?.isDemo)}
            routines={routines}
            expenses={expenses}
            onEmptySlotClick={(minute) => {
              if (window.innerWidth >= 1024 && desktopFormRef.current) {
                desktopFormRef.current.applyTimelineMinute(minute);
                return;
              }
              resetFormState({
                tab: "routine",
                defaultMinute: minute,
                defaultEndMinute: Math.min(1440, minute + 60),
              });
              setMobileSheetOpen(true);
            }}
            onFirstRoutineClick={() => {
              resetFormState({
                tab: "routine",
                defaultMinute: 540,
                defaultEndMinute: 600,
              });
              if (window.innerWidth < 1024) setMobileSheetOpen(true);
            }}
            onRoutineClick={(routine) => {
              resetFormState({ tab: "routine", editingRoutine: routine });
              if (window.innerWidth < 1024) setMobileSheetOpen(true);
            }}
            onExpenseClick={(expense) => {
              resetFormState({ tab: "expense", editingExpense: expense });
              if (window.innerWidth < 1024) setMobileSheetOpen(true);
            }}
            onRoutineChangeRange={handleRoutineChangeRange}
            onExpenseMoveMinute={handleExpenseMoveMinute}
            onOpenTemplateModal={() => setTemplateModalOpen(true)}
            onSaveDayAsTemplate={handleSaveDayAsTemplate}
          />

          <DailyReflectionCard
            key={`${selectedDate}-${reflection?.updatedAt ?? "none"}`}
            date={selectedDate}
            reflection={reflection}
            onSave={handleSaveReflection}
            onDelete={handleDeleteReflection}
          />
        </div>

        {/* Right Column: Sticky Bento Stack (DESIGN.md 4.3) */}
        <aside className="space-y-3.5 lg:sticky lg:top-20 lg:col-span-5 lg:space-y-5">
          {/* 1. Today Summary Bento Card (3-split mini indicators) */}
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                당일 요약
              </h3>
              <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                지출 {summary.expenseCount}건 · 일과 {routines.length}개
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  오늘 총 지출
                </p>
                <p className="mt-1 truncate text-base font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-lg">
                  {formatCurrency(summary.totalSpent)}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  활동 시간
                </p>
                <p className="mt-1 truncate text-base font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-lg">
                  {formatDuration(summary.totalRoutineMinutes)}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                  일과 연결 비율
                </p>
                <p className="mt-1 text-base font-bold tracking-tight tabular-nums text-[var(--accent-primary)] sm:text-lg">
                  {summary.linkedRatio}%
                </p>
              </div>
            </div>
            <BudgetPacemakerBox
              month={selectedMonth}
              pace={dailyBudgetPace}
              isInheritedBudget={isInheritedBudget}
            />
          </Card>

          {/* 2. Desktop Quick Presets Bento Card */}
          <div className="hidden lg:block">
            <QuickPresetsCard presets={presets} onTrigger={handleTriggerPreset} />
          </div>

          {/* 3. Desktop Routine & Expense Form Bento Card */}
          <Card className="hidden p-5 lg:block">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                {formState.editingExpense
                  ? "지출 내역 수정"
                  : formState.editingRoutine
                    ? "일과 블록 수정"
                    : "일과 · 지출 기록"}
              </h3>
              {formState.editingExpense || formState.editingRoutine ? (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)] dark:bg-blue-950/60">
                  편집 모드
                </span>
              ) : null}
            </div>
            <EntryFormPanel
              key={`desktop-${selectedDate}-${formKey}`}
              formRef={desktopFormRef}
              date={selectedDate}
              routines={routines}
              initial={formState}
              onSaveRoutine={handleSaveRoutine}
              onDeleteRoutine={handleDeleteRoutine}
              onSaveExpense={handleSaveExpense}
              onDeleteExpense={handleDeleteExpense}
              onCancelEdit={() => resetFormState({ tab: "expense", defaultMinute: 720 })}
            />
          </Card>

          {/* 4. Automatic Spending Pattern Diagnosis Card */}
          <SpendingInsightsCard
            month={selectedMonth}
            insights={spendingInsights}
            expenseCount={monthExpenses.length}
            variant="compact"
            showMonthlyLink
          />
        </aside>
      </div>

      {/* Mobile FAB (DESIGN.md 4.5: 52px circular +) */}
      <button
        type="button"
        aria-label="일과 또는 지출 등록"
        onClick={() => {
          resetFormState({
            tab: "expense",
            defaultMinute:
              selectedDate === today ? getCurrentMinuteOfDay() : 720,
          });
          setMobileSheetOpen(true);
        }}
        className="fixed bottom-20 right-4 z-30 flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-lg transition-transform active:scale-95 lg:hidden cursor-pointer"
      >
        <Plus className="h-6 w-6" />
      </button>

      {/* Mobile Bottom Sheet Form Modal */}
      <Modal
        open={mobileSheetOpen}
        onClose={() => {
          setMobileSheetOpen(false);
          resetFormState({ tab: "expense", defaultMinute: 720 });
        }}
        title={
          formState.editingExpense
            ? "지출 내역 수정"
            : formState.editingRoutine
              ? "일과 블록 수정"
              : "일과 · 지출 등록"
        }
        bottomSheetOnMobile
      >
        <EntryFormPanel
          key={`mobile-${selectedDate}-${formKey}`}
          date={selectedDate}
          routines={routines}
          initial={formState}
          onSaveRoutine={handleSaveRoutine}
          onDeleteRoutine={handleDeleteRoutine}
          onSaveExpense={handleSaveExpense}
          onDeleteExpense={handleDeleteExpense}
          onCancelEdit={() => {
            setMobileSheetOpen(false);
            resetFormState({ tab: "expense", defaultMinute: 720 });
          }}
        />
      </Modal>

      {/* Weekly Template Loader Modal */}
      <ApplyTemplateModal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        isDemo={Boolean(user?.isDemo)}
        date={selectedDate}
        templates={templates}
        onSwitchToLogin={() => {
          exitDemoMode();
          router.push("/");
        }}
        onApply={handleApplyTemplate}
      />
    </AppShell>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] p-6">
          <div className="mx-auto max-w-[1360px] animate-pulse space-y-5">
            <div className="h-16 rounded-2xl bg-[var(--bg-card)]" />
            <div className="h-[640px] rounded-2xl bg-[var(--bg-card)]" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
