"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarPlus, Lock, Plus, Save } from "lucide-react";
import { ACTIVITY_TYPES } from "@/constants/categories";
import { ActivityIcon, ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  formatMinutes,
  getCurrentMinuteOfDay,
  getDayOfWeekFullKorean,
  snapMinutes,
} from "@/lib/date";
import {
  clampResizeBounds,
  clusterExpensesByTime,
  findOverlappingBlock,
} from "@/lib/domain";
import { cn, formatCurrency } from "@/lib/utils";
import type { ExpensePin, RoutineBlock } from "@/types";

interface Timeline24hProps {
  date: string;
  today: string;
  isDemo: boolean;
  routines: RoutineBlock[];
  expenses: ExpensePin[];
  onEmptySlotClick: (minute: number) => void;
  onFirstRoutineClick?: () => void;
  onRoutineClick: (routine: RoutineBlock) => void;
  onExpenseClick: (expense: ExpensePin) => void;
  onRoutineChangeRange: (
    routine: RoutineBlock,
    newStart: number,
    newEnd: number,
  ) => Promise<void>;
  onExpenseMoveMinute: (expense: ExpensePin, newMinute: number) => Promise<void>;
  onOpenTemplateModal: () => void;
  onSaveDayAsTemplate?: () => void;
}

type DragState =
  | {
      kind: "resize-top" | "resize-bottom";
      block: RoutineBlock;
      previewStart: number;
      previewEnd: number;
      conflict: boolean;
    }
  | {
      kind: "move-routine";
      block: RoutineBlock;
      offsetY: number;
      previewStart: number;
      previewEnd: number;
      conflict: boolean;
    }
  | {
      kind: "move-pin";
      expense: ExpensePin;
      previewMinute: number;
    };

const PIXELS_PER_HOUR = 60; // 1px = 1 minute -> 1440px total (DESIGN.md 4.3)
const TOTAL_HEIGHT = 24 * PIXELS_PER_HOUR;

export function Timeline24h({
  date,
  today,
  isDemo,
  routines,
  expenses,
  onEmptySlotClick,
  onFirstRoutineClick,
  onRoutineClick,
  onExpenseClick,
  onRoutineChangeRange,
  onExpenseMoveMinute,
  onOpenTemplateModal,
  onSaveDayAsTemplate,
}: Timeline24hProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [currentMinute, setCurrentMinute] = useState<number | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [openClusterId, setOpenClusterId] = useState<string | null>(null);

  const dragRef = useRef<DragState | null>(null);
  const movedRef = useRef(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isToday = date === today;
  const dayFullKorean = getDayOfWeekFullKorean(date);
  const routinesRef = useRef(routines);
  useEffect(() => {
    routinesRef.current = routines;
  }, [routines]);

  // Live current time indicator
  useEffect(() => {
    if (!isToday) return;
    const update = () => setCurrentMinute(getCurrentMinuteOfDay());
    const initTimer = setTimeout(update, 0);
    const id = setInterval(update, 30_000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(id);
    };
  }, [isToday]);

  // Initial scroll position (PRD FR-03.1)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (isToday) {
      const nowMin = getCurrentMinuteOfDay();
      el.scrollTop = Math.max(0, nowMin - 180);
    } else if (routinesRef.current.length > 0) {
      const firstStart = Math.min(...routinesRef.current.map((r) => r.startMinute));
      el.scrollTop = Math.max(0, firstStart - 60);
    } else {
      el.scrollTop = 420; // 07:00
    }
  }, [date, isToday]);

  // Sum of expenses falling inside each routine block
  const routineExpenseTotals = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of routines) {
      let sum = 0;
      for (const e of expenses) {
        if (r.startMinute <= e.minute && e.minute < r.endMinute) {
          sum += e.amount;
        }
      }
      if (sum > 0) map.set(r.id, sum);
    }
    return map;
  }, [routines, expenses]);

  const clusters = useMemo(() => clusterExpensesByTime(expenses, 15), [expenses]);

  const getMinuteFromClientY = (clientY: number): number => {
    const track = trackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    const y = clientY - rect.top;
    return Math.max(0, Math.min(1440, Math.round(y)));
  };

  // Global pointer listeners during active drag
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const active = dragRef.current;
      if (!active) return;
      movedRef.current = true;
      const rawMinute = getMinuteFromClientY(e.clientY);

      if (active.kind === "resize-top" || active.kind === "resize-bottom") {
        const snapped = snapMinutes(rawMinute, 15);
        const edge = active.kind === "resize-top" ? "top" : "bottom";
        const bounds = clampResizeBounds(active.block, edge, snapped, routines);
        const next: DragState = {
          ...active,
          previewStart: bounds.startMinute,
          previewEnd: bounds.endMinute,
          conflict: false,
        };
        dragRef.current = next;
        setDragState(next);
      } else if (active.kind === "move-routine") {
        const duration = active.block.endMinute - active.block.startMinute;
        const desiredStart = snapMinutes(rawMinute - active.offsetY, 15);
        const clampedStart = Math.max(0, Math.min(1440 - duration, desiredStart));
        const clampedEnd = clampedStart + duration;
        const conflict = Boolean(
          findOverlappingBlock(clampedStart, clampedEnd, routines, active.block.id),
        );
        const next: DragState = {
          ...active,
          previewStart: clampedStart,
          previewEnd: clampedEnd,
          conflict,
        };
        dragRef.current = next;
        setDragState(next);
      } else if (active.kind === "move-pin") {
        const snapped = Math.max(0, Math.min(1435, snapMinutes(rawMinute, 5)));
        const next: DragState = {
          ...active,
          previewMinute: snapped,
        };
        dragRef.current = next;
        setDragState(next);
      }
    };

    const handlePointerUp = async () => {
      const active = dragRef.current;
      dragRef.current = null;
      setDragState(null);
      if (!active || !movedRef.current) return;

      if (active.kind === "resize-top" || active.kind === "resize-bottom") {
        if (
          active.previewStart !== active.block.startMinute ||
          active.previewEnd !== active.block.endMinute
        ) {
          await onRoutineChangeRange(active.block, active.previewStart, active.previewEnd);
        }
      } else if (active.kind === "move-routine") {
        if (
          active.previewStart !== active.block.startMinute ||
          active.previewEnd !== active.block.endMinute
        ) {
          await onRoutineChangeRange(active.block, active.previewStart, active.previewEnd);
        }
      } else if (active.kind === "move-pin") {
        if (active.previewMinute !== active.expense.minute) {
          await onExpenseMoveMinute(active.expense, active.previewMinute);
        }
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [dragState, routines, onRoutineChangeRange, onExpenseMoveMinute]);

  const cancelLongPress = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const beginDrag = (next: DragState) => {
    movedRef.current = false;
    dragRef.current = next;
    setDragState(next);
  };

  const handleRoutinePointerDown = (
    e: React.PointerEvent,
    block: RoutineBlock,
    kind: "move-routine" | "resize-top" | "resize-bottom",
  ) => {
    e.stopPropagation();
    const pointerMin = getMinuteFromClientY(e.clientY);
    const offsetY = pointerMin - block.startMinute;

    const payload: DragState =
      kind === "move-routine"
        ? {
            kind,
            block,
            offsetY,
            previewStart: block.startMinute,
            previewEnd: block.endMinute,
            conflict: false,
          }
        : {
            kind,
            block,
            previewStart: block.startMinute,
            previewEnd: block.endMinute,
            conflict: false,
          };

    // PRD FR-03.6 & DESIGN.md 5.1: Touch uses 300ms long-press on body, immediate on resize handle
    if (e.pointerType === "touch" && kind === "move-routine") {
      cancelLongPress();
      const startX = e.clientX;
      const startY = e.clientY;
      const onCancelTouch = (ev: PointerEvent) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
          cancelLongPress();
          window.removeEventListener("pointermove", onCancelTouch);
          window.removeEventListener("pointerup", cleanupTouch);
        }
      };
      const cleanupTouch = () => {
        cancelLongPress();
        window.removeEventListener("pointermove", onCancelTouch);
        window.removeEventListener("pointerup", cleanupTouch);
      };
      window.addEventListener("pointermove", onCancelTouch);
      window.addEventListener("pointerup", cleanupTouch);
      longPressTimerRef.current = setTimeout(() => {
        window.removeEventListener("pointermove", onCancelTouch);
        window.removeEventListener("pointerup", cleanupTouch);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(15);
        }
        beginDrag(payload);
      }, 300);
    } else {
      beginDrag(payload);
    }
  };

  const handlePinPointerDown = (e: React.PointerEvent, expense: ExpensePin) => {
    e.stopPropagation();
    const payload: DragState = {
      kind: "move-pin",
      expense,
      previewMinute: expense.minute,
    };

    if (e.pointerType === "touch") {
      cancelLongPress();
      const startX = e.clientX;
      const startY = e.clientY;
      const onCancelTouch = (ev: PointerEvent) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) {
          cancelLongPress();
          window.removeEventListener("pointermove", onCancelTouch);
          window.removeEventListener("pointerup", cleanupTouch);
        }
      };
      const cleanupTouch = () => {
        cancelLongPress();
        window.removeEventListener("pointermove", onCancelTouch);
        window.removeEventListener("pointerup", cleanupTouch);
      };
      window.addEventListener("pointermove", onCancelTouch);
      window.addEventListener("pointerup", cleanupTouch);
      longPressTimerRef.current = setTimeout(() => {
        window.removeEventListener("pointermove", onCancelTouch);
        window.removeEventListener("pointerup", cleanupTouch);
        beginDrag(payload);
      }, 300);
    } else {
      beginDrag(payload);
    }
  };

  const handleTrackClick = (e: React.MouseEvent) => {
    setOpenClusterId(null);
    if (movedRef.current) {
      movedRef.current = false;
      return;
    }
    const rawMin = getMinuteFromClientY(e.clientY);
    const snapped = Math.max(0, Math.min(1425, snapMinutes(rawMin, 15, "floor")));
    onEmptySlotClick(snapped);
  };

  const isEmpty = routines.length === 0 && expenses.length === 0;

  return (
    <Card className="flex flex-col overflow-hidden p-0">
      {/* Card Header (DESIGN.md 4.3) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] px-5 py-3.5">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            오늘의 타임라인
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            빈 시간 클릭 등록 · 블록 상하 리사이즈(15분) · 지출 핀 드래그 이동
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!isDemo && routines.length > 0 && onSaveDayAsTemplate ? (
            <Button
              variant="ghost"
              size="xs"
              onClick={onSaveDayAsTemplate}
              title={`현재 일과를 ${dayFullKorean} 기본 시간표로 저장`}
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{dayFullKorean} 시간표로 저장</span>
            </Button>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenTemplateModal}
            className="gap-1.5"
          >
            {isDemo ? (
              <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            ) : (
              <CalendarPlus className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            )}
            <span>[{dayFullKorean.slice(0, 1)}] 기본 시간표 불러오기</span>
          </Button>
        </div>
      </div>

      {/* Scrollable 24-Hour Body (h-[680px], 1440px track) */}
      <div
        ref={scrollRef}
        className={cn(
          "timeline-scroll relative h-[640px] overflow-y-auto lg:h-[680px]",
          dragState ? "select-none touch-none" : "",
        )}
      >
        <div className="relative flex" style={{ height: `${TOTAL_HEIGHT + 24}px` }}>
          {/* Left 52px Hour Ruler */}
          <div className="relative w-[52px] shrink-0 border-r border-[var(--border-default)] bg-[var(--bg-card)]">
            {Array.from({ length: 25 }, (_, hour) => (
              <div
                key={hour}
                className="pointer-events-none absolute right-2 text-[11px] font-medium tabular-nums text-[var(--text-muted)]"
                style={{ top: `${hour * PIXELS_PER_HOUR + 4}px` }}
              >
                {formatMinutes(hour * 60)}
              </div>
            ))}
          </div>

          {/* Main Interactive Track */}
          <div
            ref={trackRef}
            onClick={handleTrackClick}
            className="relative flex-1 cursor-crosshair"
            style={{ marginTop: "10px", height: `${TOTAL_HEIGHT}px` }}
          >
            {/* Hour & 30-min Grid Lines */}
            {Array.from({ length: 24 }, (_, hour) => (
              <div
                key={hour}
                className="pointer-events-none absolute inset-x-0"
                style={{ top: `${hour * PIXELS_PER_HOUR}px`, height: `${PIXELS_PER_HOUR}px` }}
              >
                <div className="h-0 border-t border-[var(--border-default)]" />
                <div
                  className="absolute inset-x-0 border-t border-dashed border-[var(--border-dashed)] opacity-60"
                  style={{ top: `${PIXELS_PER_HOUR / 2}px` }}
                />
              </div>
            ))}
            <div
              className="pointer-events-none absolute inset-x-0 border-t border-[var(--border-default)]"
              style={{ top: `${TOTAL_HEIGHT}px` }}
            />

            {/* Empty State Overlay (DESIGN.md 5.3) */}
            {isEmpty ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-6 top-[450px] z-10 rounded-2xl border border-dashed border-[var(--border-dashed)] bg-[var(--bg-card)]/95 p-6 text-center shadow-xs"
              >
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  아직 기록된 일과와 지출이 없습니다
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  타임라인의 빈 시간대를 클릭하거나 아래 버튼으로 하루를 시작해 보세요.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      onFirstRoutineClick ? onFirstRoutineClick() : onEmptySlotClick(540)
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    첫 일과 등록하기
                  </Button>
                  <Button variant="outline" size="sm" onClick={onOpenTemplateModal}>
                    {isDemo ? <Lock className="h-3.5 w-3.5" /> : <CalendarPlus className="h-3.5 w-3.5" />}
                    기본 시간표 불러오기
                  </Button>
                </div>
              </div>
            ) : null}

            {/* Routine Blocks */}
            {routines.map((block) => {
              const isDraggingThis =
                dragState &&
                dragState.kind !== "move-pin" &&
                dragState.block.id === block.id;

              const start = isDraggingThis ? dragState.previewStart : block.startMinute;
              const end = isDraggingThis ? dragState.previewEnd : block.endMinute;
              const duration = end - start;
              const isCompact = duration <= 35;
              const meta = ACTIVITY_TYPES[block.activityType];
              const expenseSum = routineExpenseTotals.get(block.id);

              return (
                <div
                  key={block.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${block.title} ${formatMinutes(start)}부터 ${formatMinutes(end)}`}
                  title={`${block.title} (${formatMinutes(start)}–${formatMinutes(end)})${block.memo ? `\n${block.memo}` : ""}`}
                  onPointerDown={(e) => handleRoutinePointerDown(e, block, "move-routine")}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (movedRef.current) {
                      movedRef.current = false;
                      return;
                    }
                    onRoutineClick(block);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onRoutineClick(block);
                    }
                  }}
                  className={cn(
                    "group absolute left-2 right-2 overflow-visible rounded-xl transition-shadow focus-visible:outline-2 focus-visible:outline-[var(--accent-primary)]",
                    isDraggingThis
                      ? "z-30 scale-[1.01] opacity-85 shadow-lg cursor-grabbing"
                      : "z-10 cursor-grab hover:shadow-sm",
                    isDraggingThis && dragState.conflict && "ring-2 ring-red-500",
                  )}
                  style={{
                    top: `${start + 1}px`,
                    height: `${Math.max(22, duration - 2)}px`,
                    backgroundColor: meta.bgVar,
                    color: meta.fgVar,
                    borderLeft: `3px solid ${meta.fgVar}`,
                  }}
                >
                  {/* Top Resize Handle (DESIGN.md 5.1: 24px x 4px pill) */}
                  <div
                    role="slider"
                    aria-label="시작 시각 조절"
                    aria-valuenow={start}
                    onPointerDown={(e) => handleRoutinePointerDown(e, block, "resize-top")}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-x-0 -top-1.5 flex h-3 cursor-ns-resize items-center justify-center opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <span
                      className="h-1 w-6 rounded-full"
                      style={{ backgroundColor: meta.fgVar }}
                    />
                  </div>

                  {/* Block Content */}
                  <div
                    className={cn(
                      "flex h-full w-full overflow-hidden px-3",
                      isCompact
                        ? "items-center justify-between gap-2 py-0.5"
                        : "flex-col justify-between py-2",
                    )}
                  >
                    <div className="flex min-w-0 items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <ActivityIcon type={block.activityType} className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate text-sm font-medium">{block.title}</span>
                        <span className="shrink-0 text-xs font-medium tabular-nums opacity-75">
                          {formatMinutes(start)}–{formatMinutes(end)}
                        </span>
                      </div>

                      {expenseSum ? (
                        <span className="shrink-0 rounded-full border border-[var(--pin-border)] bg-[var(--pin-bg)] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--pin-text)]">
                          {formatCurrency(expenseSum)}
                        </span>
                      ) : null}
                    </div>

                    {!isCompact && block.memo ? (
                      <p className="truncate text-xs opacity-75">{block.memo}</p>
                    ) : null}
                  </div>

                  {/* Live Drag Snap Tooltip */}
                  {isDraggingThis ? (
                    <div
                      className={cn(
                        "pointer-events-none absolute -top-7 left-2 z-40 rounded-lg px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white shadow",
                        dragState.conflict ? "bg-red-500" : "bg-slate-900",
                      )}
                    >
                      {dragState.conflict
                        ? "시간 충돌"
                        : `${formatMinutes(start)} – ${formatMinutes(end)}`}
                    </div>
                  ) : null}

                  {/* Bottom Resize Handle */}
                  <div
                    role="slider"
                    aria-label="종료 시각 조절"
                    aria-valuenow={end}
                    onPointerDown={(e) => handleRoutinePointerDown(e, block, "resize-bottom")}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-x-0 -bottom-1.5 flex h-3 cursor-ns-resize items-center justify-center opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <span
                      className="h-1 w-6 rounded-full"
                      style={{ backgroundColor: meta.fgVar }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Current Time Indicator Line (DESIGN.md 2.2: #EF4444 2px + 8px dot) */}
            {isToday && currentMinute !== null ? (
              <div
                className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                style={{ top: `${currentMinute}px`, transform: "translateY(-50%)" }}
              >
                <span className="-ml-1 h-2 w-2 rounded-full bg-[#EF4444]" />
                <div className="h-[2px] flex-1 bg-[#EF4444]" />
                <span className="mr-1 rounded-full bg-[#EF4444] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                  {formatMinutes(currentMinute)}
                </span>
              </div>
            ) : null}

            {/* Expense Pins Overlay (DESIGN.md 2.2 & 4.3, PRD FR-03.3) */}
            {clusters.map((cluster) => {
              const isClustered = cluster.expenses.length >= 3;

              if (isClustered) {
                const isOpen = openClusterId === cluster.id;
                return (
                  <div
                    key={cluster.id}
                    className="absolute inset-x-2 z-20 flex items-center justify-end pointer-events-none"
                    style={{
                      top: `${cluster.anchorMinute}px`,
                      transform: "translateY(-50%)",
                    }}
                  >
                    <div className="h-[1px] flex-1 bg-[var(--pin-border)] opacity-60" />
                    <div className="pointer-events-auto relative mr-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenClusterId(isOpen ? null : cluster.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pin-border)] bg-[var(--pin-bg)] px-2.5 py-1 text-xs font-semibold tabular-nums text-[var(--pin-text)] shadow-xs transition-transform hover:scale-[1.02] cursor-pointer"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--pin-dot)]" />
                        <span>
                          +{cluster.expenses.length}건 ({formatCurrency(cluster.totalAmount)})
                        </span>
                      </button>

                      {isOpen ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-9 z-40 w-64 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-2 shadow-xl"
                        >
                          <div className="mb-1 flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                            <span>{formatMinutes(cluster.anchorMinute)} 부근 지출</span>
                            <span className="tabular-nums text-[var(--pin-text)]">
                              {formatCurrency(cluster.totalAmount)}
                            </span>
                          </div>
                          <div className="space-y-1">
                            {cluster.expenses.map((exp) => (
                              <button
                                key={exp.id}
                                type="button"
                                onClick={() => {
                                  setOpenClusterId(null);
                                  onExpenseClick(exp);
                                }}
                                className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
                              >
                                <div className="flex min-w-0 items-center gap-1.5">
                                  <ExpenseCategoryIcon
                                    category={exp.expenseCategory}
                                    className="h-3.5 w-3.5 shrink-0 text-[var(--pin-text)]"
                                  />
                                  <span className="truncate font-medium text-[var(--text-primary)]">
                                    {exp.title}
                                  </span>
                                  <span className="shrink-0 tabular-nums text-[var(--text-muted)]">
                                    {formatMinutes(exp.minute)}
                                  </span>
                                </div>
                                <span className="shrink-0 font-semibold tabular-nums text-[var(--pin-text)]">
                                  {formatCurrency(exp.amount)}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              }

              // 1 or 2 expenses side-by-side (PRD FR-03.3)
              const singleDragging =
                dragState?.kind === "move-pin" &&
                cluster.expenses.some((e) => e.id === dragState.expense.id);

              const anchorTop =
                singleDragging && dragState?.kind === "move-pin"
                  ? dragState.previewMinute
                  : cluster.anchorMinute;

              return (
                <div
                  key={cluster.id}
                  className={cn(
                    "pointer-events-none absolute inset-x-2 flex items-center justify-end",
                    singleDragging ? "z-30" : "z-20",
                  )}
                  style={{
                    top: `${anchorTop}px`,
                    transform: "translateY(-50%)",
                  }}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pin-dot)]" />
                  <div className="h-[1px] flex-1 bg-[var(--pin-border)] opacity-55" />
                  <div className="pointer-events-auto mr-1 flex max-w-[85%] flex-wrap items-center justify-end gap-1">
                    {cluster.expenses.map((exp) => {
                      const isDraggingPin =
                        dragState?.kind === "move-pin" && dragState.expense.id === exp.id;
                      const displayMin = isDraggingPin ? dragState.previewMinute : exp.minute;
                      return (
                        <button
                          key={exp.id}
                          type="button"
                          onPointerDown={(e) => handlePinPointerDown(e, exp)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (movedRef.current) {
                              movedRef.current = false;
                              return;
                            }
                            onExpenseClick(exp);
                          }}
                          title={`${formatMinutes(displayMin)} · ${exp.title} · ${formatCurrency(exp.amount)} (${ACTIVITY_TYPES[exp.linkedActivityType].label})`}
                          className={cn(
                            "relative inline-flex max-w-[210px] items-center gap-1.5 rounded-full border border-[var(--pin-border)] bg-[var(--pin-bg)] px-2.5 py-1 text-xs font-medium text-[var(--pin-text)] shadow-xs transition-transform",
                            isDraggingPin
                              ? "scale-105 cursor-grabbing shadow-md ring-2 ring-[var(--pin-dot)]"
                              : "cursor-grab hover:scale-[1.02]",
                          )}
                        >
                          <ExpenseCategoryIcon
                            category={exp.expenseCategory}
                            className="h-3 w-3 shrink-0"
                          />
                          <span className="truncate">{exp.title}</span>
                          <span className="shrink-0 font-bold tabular-nums">
                            {formatCurrency(exp.amount)}
                          </span>
                          {isDraggingPin ? (
                            <span className="pointer-events-none absolute -top-6 right-1 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-white">
                              {formatMinutes(displayMin)}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Card>
  );
}
