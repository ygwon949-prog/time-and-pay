"use client";

import { useImperativeHandle, useMemo, useState, type FormEvent, type Ref } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import {
  ACTIVITY_TYPES,
  ALL_ACTIVITY_LIST,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LIST,
  ROUTINE_ACTIVITY_LIST,
} from "@/constants/categories";
import { ActivityIcon, ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { Button } from "@/components/ui/Button";
import { formatMinutes, parseTimeToMinutes } from "@/lib/date";
import { matchExpenseActivity } from "@/lib/domain";
import { cn } from "@/lib/utils";
import type {
  ActivityType,
  ExpenseCategory,
  ExpensePin,
  RoutineActivityType,
  RoutineBlock,
} from "@/types";

export interface EntryFormInitialState {
  tab: "expense" | "routine";
  editingRoutine?: RoutineBlock | null;
  editingExpense?: ExpensePin | null;
  defaultMinute?: number;
  defaultEndMinute?: number;
  prefillRoutine?: {
    activityType: RoutineActivityType;
    title: string;
    durationMinutes: number;
  };
  notice?: string;
}

export interface EntryFormPanelHandle {
  applyTimelineMinute: (minute: number) => void;
}

interface EntryFormPanelProps {
  formRef?: Ref<EntryFormPanelHandle>;
  date: string;
  routines: RoutineBlock[];
  initial: EntryFormInitialState;
  onSaveRoutine: (payload: {
    id?: string;
    date: string;
    startMinute: number;
    endMinute: number;
    isNextDay: boolean;
    activityType: RoutineActivityType;
    title: string;
    memo?: string;
  }) => Promise<boolean>;
  onDeleteRoutine?: (routine: RoutineBlock, deleteLinkedSplit: boolean) => Promise<void>;
  onSaveExpense: (payload: {
    id?: string;
    date: string;
    minute: number;
    title: string;
    amount: number;
    expenseCategory: ExpenseCategory;
    linkedActivityType: ActivityType;
    isActivityOverridden: boolean;
    memo?: string;
  }) => Promise<boolean>;
  onDeleteExpense?: (expense: ExpensePin) => Promise<void>;
  onCancelEdit?: () => void;
}

function formatNumberInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("ko-KR");
}

function parseNumberInput(formatted: string): number {
  const digits = formatted.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

export function EntryFormPanel({
  formRef,
  date,
  routines,
  initial,
  onSaveRoutine,
  onDeleteRoutine,
  onSaveExpense,
  onDeleteExpense,
  onCancelEdit,
}: EntryFormPanelProps) {
  const isEditing = Boolean(initial.editingRoutine || initial.editingExpense);
  const [tab, setTab] = useState<"expense" | "routine">(initial.tab);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initial.notice ?? null);

  // Routine form states (initialized cleanly from props; parent passes key when resetting)
  const initialRtStart = initial.editingRoutine
    ? formatMinutes(initial.editingRoutine.startMinute)
    : formatMinutes(initial.defaultMinute ?? 540);
  const initialRtEnd = initial.editingRoutine
    ? formatMinutes(initial.editingRoutine.endMinute)
    : initial.prefillRoutine
      ? formatMinutes(
          Math.min(1440, (initial.defaultMinute ?? 540) + initial.prefillRoutine.durationMinutes),
        )
      : formatMinutes(
          initial.defaultEndMinute ?? Math.min(1440, (initial.defaultMinute ?? 540) + 60),
        );

  const [rtDate, setRtDate] = useState(initial.editingRoutine?.date ?? date);
  const [rtStart, setRtStart] = useState(initialRtStart);
  const [rtEnd, setRtEnd] = useState(initialRtEnd);
  const [rtNextDay, setRtNextDay] = useState(false);
  const [rtType, setRtType] = useState<RoutineActivityType>(
    initial.editingRoutine?.activityType ?? initial.prefillRoutine?.activityType ?? "study",
  );
  const [rtTitle, setRtTitle] = useState(
    initial.editingRoutine?.title ?? initial.prefillRoutine?.title ?? "",
  );
  const [rtMemo, setRtMemo] = useState(initial.editingRoutine?.memo ?? "");
  const [confirmSplitDelete, setConfirmSplitDelete] = useState(false);

  // Expense form states
  const [exDate, setExDate] = useState(initial.editingExpense?.date ?? date);
  const [exTime, setExTime] = useState(
    initial.editingExpense
      ? formatMinutes(initial.editingExpense.minute)
      : formatMinutes(Math.min(1439, initial.defaultMinute ?? 720)),
  );
  const [exTitle, setExTitle] = useState(initial.editingExpense?.title ?? "");
  const [exAmountText, setExAmountText] = useState(
    initial.editingExpense ? initial.editingExpense.amount.toLocaleString("ko-KR") : "",
  );
  const [exCategory, setExCategory] = useState<ExpenseCategory>(
    initial.editingExpense?.expenseCategory ?? "food",
  );
  const [exOverridden, setExOverridden] = useState(
    initial.editingExpense?.isActivityOverridden ?? false,
  );
  const [exManualActivity, setExManualActivity] = useState<ActivityType>(
    initial.editingExpense?.linkedActivityType ?? "unassigned",
  );
  const [exMemo, setExMemo] = useState(initial.editingExpense?.memo ?? "");

  useImperativeHandle(
    formRef,
    () => ({
      applyTimelineMinute(minute: number) {
        setRtStart(formatMinutes(minute));
        setExTime(formatMinutes(Math.min(1439, minute)));
        setError(null);
      },
    }),
    [],
  );

  const parsedExMinute = Math.min(1439, parseTimeToMinutes(exTime));
  const autoMatch = useMemo(() => {
    if (exDate !== date) {
      return { activityType: "unassigned" as ActivityType, matchedBlock: null };
    }
    return matchExpenseActivity(parsedExMinute, routines);
  }, [exDate, date, parsedExMinute, routines]);

  const effectiveExpenseActivity: ActivityType = exOverridden
    ? exManualActivity
    : autoMatch.activityType;

  const handleRoutineSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const startMinute = parseTimeToMinutes(rtStart);
    const endMinute = parseTimeToMinutes(rtEnd);

    if (!rtNextDay && endMinute === startMinute) {
      setError("종료 시각은 시작 시각과 달라야 합니다.");
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onSaveRoutine({
        id: initial.editingRoutine?.id,
        date: rtDate,
        startMinute,
        endMinute,
        isNextDay: rtNextDay,
        activityType: rtType,
        title: rtTitle.trim() || ACTIVITY_TYPES[rtType].label,
        memo: rtMemo.trim() || undefined,
      });
      if (ok && !isEditing) {
        setRtTitle("");
        setRtMemo("");
        setRtNextDay(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExpenseSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const amount = parseNumberInput(exAmountText);
    if (!exTitle.trim()) {
      setError("지출 항목명을 입력해 주세요.");
      return;
    }
    if (amount <= 0) {
      setError("금액은 1원 이상 정수로 입력해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const ok = await onSaveExpense({
        id: initial.editingExpense?.id,
        date: exDate,
        minute: parsedExMinute,
        title: exTitle.trim(),
        amount,
        expenseCategory: exCategory,
        linkedActivityType: effectiveExpenseActivity,
        isActivityOverridden: exOverridden,
        memo: exMemo.trim() || undefined,
      });
      if (ok && !isEditing) {
        setExTitle("");
        setExAmountText("");
        setExMemo("");
        setExOverridden(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Segment Tabs (only when creating new) */}
      {!isEditing ? (
        <div className="grid grid-cols-2 rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab("expense");
              setError(null);
            }}
            className={cn(
              "rounded-lg py-2 transition-colors cursor-pointer",
              tab === "expense"
                ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]",
            )}
          >
            + 지출 등록
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("routine");
              setError(null);
            }}
            className={cn(
              "rounded-lg py-2 transition-colors cursor-pointer",
              tab === "routine"
                ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]",
            )}
          >
            + 일과 등록
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-300">
          {error}
        </div>
      ) : null}

      {tab === "expense" ? (
        <form onSubmit={handleExpenseSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                날짜
              </label>
              <input
                type="date"
                required
                value={exDate}
                onChange={(e) => setExDate(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2.5 text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                지출 시각
              </label>
              <input
                type="time"
                required
                value={exTime}
                onChange={(e) => setExTime(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2.5 text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            <div className="col-span-3">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                항목명
              </label>
              <input
                type="text"
                required
                maxLength={40}
                value={exTitle}
                onChange={(e) => setExTitle(e.target.value)}
                placeholder="예: 아메리카노, 점심 학식"
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                금액 (₩)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={exAmountText}
                onChange={(e) => setExAmountText(formatNumberInput(e.target.value))}
                placeholder="4,500"
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 text-right text-sm font-semibold tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
          </div>

          {/* Category Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              지출 카테고리
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {EXPENSE_CATEGORY_LIST.map((cat) => {
                const selected = exCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setExCategory(cat)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      selected
                        ? "border-[var(--pin-border)] bg-[var(--pin-bg)] text-[var(--pin-text)] font-semibold"
                        : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]",
                    )}
                  >
                    <ExpenseCategoryIcon category={cat} className="h-3 w-3 shrink-0" />
                    <span className="truncate">{EXPENSE_CATEGORIES[cat].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Linked Activity Auto-match + Manual Override (PRD FR-03.4 & DESIGN.md 4.3) */}
          <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[var(--text-secondary)]">
                연결 활동 유형
              </span>
              {exOverridden ? (
                <button
                  type="button"
                  onClick={() => setExOverridden(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  자동 매칭 복원
                </button>
              ) : (
                <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  {autoMatch.matchedBlock
                    ? `자동 매칭: ${autoMatch.matchedBlock.title}`
                    : "일과 외 (자동 매칭)"}
                </span>
              )}
            </div>

            <select
              aria-label="연결 활동 유형"
              value={effectiveExpenseActivity}
              onChange={(e) => {
                const nextVal = e.target.value as ActivityType;
                setExManualActivity(nextVal);
                setExOverridden(true);
              }}
              className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            >
              {ALL_ACTIVITY_LIST.map((act) => (
                <option key={act} value={act}>
                  {ACTIVITY_TYPES[act].label}
                  {!exOverridden && act === autoMatch.activityType ? " (자동)" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              메모 (선택)
            </label>
            <input
              type="text"
              maxLength={200}
              value={exMemo}
              onChange={(e) => setExMemo(e.target.value)}
              placeholder="간단한 소비 메모"
              className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting
                ? "저장 중..."
                : initial.editingExpense
                  ? "지출 수정 저장"
                  : "타임라인에 지출 핀 꽂기"}
            </Button>
            {initial.editingExpense && onDeleteExpense ? (
              <Button
                variant="danger"
                size="md"
                onClick={() => onDeleteExpense(initial.editingExpense!)}
                aria-label="지출 삭제"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
            {isEditing && onCancelEdit ? (
              <Button variant="outline" size="md" onClick={onCancelEdit}>
                취소
              </Button>
            ) : null}
          </div>
        </form>
      ) : (
        <form onSubmit={handleRoutineSubmit} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                날짜
              </label>
              <input
                type="date"
                required
                value={rtDate}
                onChange={(e) => setRtDate(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                시작
              </label>
              <input
                type="time"
                required
                value={rtStart}
                onChange={(e) => setRtStart(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                종료
              </label>
              <input
                type="time"
                required
                value={rtEnd}
                onChange={(e) => setRtEnd(e.target.value)}
                className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 text-xs tabular-nums text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
              />
            </div>
          </div>

          {!initial.editingRoutine ? (
            <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={rtNextDay}
                onChange={(e) => setRtNextDay(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[var(--accent-primary)]"
              />
              <span>자정 넘김 (다음 날 종료 · 자동 2블록 분할)</span>
            </label>
          ) : null}

          {/* Activity Type Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              활동 유형
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {ROUTINE_ACTIVITY_LIST.map((act) => {
                const meta = ACTIVITY_TYPES[act];
                const selected = rtType === act;
                return (
                  <button
                    key={act}
                    type="button"
                    onClick={() => setRtType(act)}
                    className={cn(
                      "flex items-center justify-center gap-1 rounded-xl border px-2 py-1.5 text-xs font-medium transition-all cursor-pointer",
                      selected
                        ? "font-semibold ring-1 ring-offset-1 ring-offset-[var(--bg-card)]"
                        : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]",
                    )}
                    style={
                      selected
                        ? {
                            backgroundColor: meta.bgVar,
                            color: meta.fgVar,
                            borderColor: meta.fgVar,
                          }
                        : undefined
                    }
                  >
                    <ActivityIcon type={act} className="h-3 w-3 shrink-0" />
                    <span className="truncate">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              일과 제목 (미입력 시 유형명 자동 적용)
            </label>
            <input
              type="text"
              maxLength={40}
              value={rtTitle}
              onChange={(e) => setRtTitle(e.target.value)}
              placeholder={`예: ${ACTIVITY_TYPES[rtType].label}`}
              className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              메모 (선택)
            </label>
            <input
              type="text"
              maxLength={200}
              value={rtMemo}
              onChange={(e) => setRtMemo(e.target.value)}
              placeholder="일과 관련 메모"
              className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
            />
          </div>

          {confirmSplitDelete && initial.editingRoutine && onDeleteRoutine ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 space-y-2 dark:border-red-900 dark:bg-red-950/40">
              <p className="text-xs font-medium text-red-700 dark:text-red-300">
                자정을 넘어 분할된 일과입니다. 어떻게 삭제할까요?
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => onDeleteRoutine(initial.editingRoutine!, false)}
                >
                  이 날짜 블록만 삭제
                </Button>
                <Button
                  variant="danger"
                  size="xs"
                  onClick={() => onDeleteRoutine(initial.editingRoutine!, true)}
                >
                  자정 연결 블록 함께 삭제
                </Button>
              </div>
            </div>
          ) : null}

          <div className="flex items-center gap-2 pt-1">
            <Button type="submit" disabled={submitting} className="flex-1">
              {submitting
                ? "저장 중..."
                : initial.editingRoutine
                  ? "일과 수정 저장"
                  : "타임라인에 일과 추가"}
            </Button>
            {initial.editingRoutine && onDeleteRoutine ? (
              <Button
                variant="danger"
                size="md"
                aria-label="일과 삭제"
                onClick={() => {
                  if (initial.editingRoutine?.splitGroupId) {
                    setConfirmSplitDelete(true);
                  } else {
                    onDeleteRoutine(initial.editingRoutine!, false);
                  }
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
            {isEditing && onCancelEdit ? (
              <Button variant="outline" size="md" onClick={onCancelEdit}>
                취소
              </Button>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}
