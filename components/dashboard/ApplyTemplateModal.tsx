"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Lock, Settings2 } from "lucide-react";
import { ACTIVITY_TYPES } from "@/constants/categories";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatMinutes, getDayOfWeek, getDayOfWeekFullKorean } from "@/lib/date";
import type { WeeklyRoutineTemplate } from "@/types";

interface ApplyTemplateModalProps {
  open: boolean;
  onClose: () => void;
  isDemo: boolean;
  date: string;
  templates: WeeklyRoutineTemplate[];
  onSwitchToLogin: () => void;
  onApply: (options: {
    scope: "day" | "week";
    mode: "fill-empty" | "overwrite";
  }) => Promise<void>;
}

export function ApplyTemplateModal({
  open,
  onClose,
  isDemo,
  date,
  templates,
  onSwitchToLogin,
  onApply,
}: ApplyTemplateModalProps) {
  const [scope, setScope] = useState<"day" | "week">("day");
  const [mode, setMode] = useState<"fill-empty" | "overwrite">("fill-empty");
  const [applying, setApplying] = useState(false);

  const dow = getDayOfWeek(date);
  const dayLabel = getDayOfWeekFullKorean(date);
  const todayTemplate = templates.find((t) => t.dayOfWeek === dow);
  const hasAnyTemplate = templates.some((t) => t.slots.length > 0);

  const handleConfirm = async () => {
    setApplying(true);
    try {
      await onApply({ scope, mode });
      onClose();
    } finally {
      setApplying(false);
    }
  };

  if (isDemo) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title="주간 기본 타임라인 (로그인 전용)"
        subtitle="매일 반복되는 기본 시간표를 원클릭으로 불러올 수 있어요."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4 text-center">
            <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-card)] text-[var(--accent-primary)]">
              <Lock className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              로그인 후 나만의 주간 기본 타임라인을 저장·불러오기 할 수 있습니다
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              월~일 요일별 기본 일과를 한 번 설정해 두면 새로운 날짜에 1클릭으로 채우고,
              바뀐 일정과 지출 핀만 가볍게 얹어 1분 만에 하루를 기록할 수 있습니다.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              계속 체험하기
            </Button>
            <Button onClick={onSwitchToLogin}>로그인하고 시작하기</Button>
          </div>
        </div>
      </Modal>
    );
  }

  const canApply = scope === "day" ? Boolean(todayTemplate && todayTemplate.slots.length > 0) : hasAnyTemplate;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${dayLabel} 기본 시간표 불러오기`}
      subtitle="저장된 주간 기본 타임라인을 현재 날짜 또는 이번 주 전체에 적용합니다."
    >
      <div className="space-y-4">
        {/* Scope selection */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">적용 범위</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setScope("day")}
              className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                scope === "day"
                  ? "border-[var(--accent-primary)] bg-blue-50/70 dark:bg-blue-950/40"
                  : "border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <p className="font-semibold text-[var(--text-primary)]">선택한 날짜만 적용</p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                {date} ({dayLabel}) · {todayTemplate?.slots.length ?? 0}개 블록
              </p>
            </button>
            <button
              type="button"
              onClick={() => setScope("week")}
              className={`rounded-xl border p-3 text-left text-xs transition-colors cursor-pointer ${
                scope === "week"
                  ? "border-[var(--accent-primary)] bg-blue-50/70 dark:bg-blue-950/40"
                  : "border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              <p className="font-semibold text-[var(--text-primary)]">이번 주 전체 (월~일)</p>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                7개 요일별 템플릿을 한 번에 적용
              </p>
            </button>
          </div>
        </div>

        {/* Conflict Strategy */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[var(--text-secondary)]">기존 일과 처리 방식</p>
          <div className="space-y-2 text-xs">
            <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 cursor-pointer">
              <input
                type="radio"
                name="tpl-mode"
                checked={mode === "fill-empty"}
                onChange={() => setMode("fill-empty")}
                className="mt-0.5 accent-[var(--accent-primary)]"
              />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  빈 시간대만 채우기 (권장)
                </p>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  이미 등록된 일과는 유지하고, 겹치지 않는 템플릿 블록만 안전하게 추가합니다.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 cursor-pointer">
              <input
                type="radio"
                name="tpl-mode"
                checked={mode === "overwrite"}
                onChange={() => setMode("overwrite")}
                className="mt-0.5 accent-[var(--accent-primary)]"
              />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">기존 일과 덮어쓰기</p>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  기존 일과만 교체하며, 등록된 지출 핀은 보존되고 새 일과 기준으로 자동 재매칭됩니다.
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Preview of day template */}
        {scope === "day" ? (
          todayTemplate && todayTemplate.slots.length > 0 ? (
            <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3">
              <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                {dayLabel} 템플릿 미리보기
              </p>
              <div className="space-y-1.5">
                {todayTemplate.slots.map((slot) => {
                  const meta = ACTIVITY_TYPES[slot.activityType];
                  return (
                    <div
                      key={slot.id}
                      className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs"
                      style={{
                        backgroundColor: meta.bgVar,
                        color: meta.fgVar,
                        borderLeft: `3px solid ${meta.fgVar}`,
                      }}
                    >
                      <span className="font-medium">{slot.title}</span>
                      <span className="tabular-nums opacity-85">
                        {formatMinutes(slot.startMinute)}–{formatMinutes(slot.endMinute)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-dashed)] p-4 text-center text-xs text-[var(--text-secondary)]">
              <CalendarDays className="mx-auto mb-1.5 h-5 w-5 text-[var(--text-muted)]" />
              <p>먼저 {dayLabel} 기본 시간표를 설정해 주세요.</p>
              <Link
                href="/settings#weekly-template"
                onClick={onClose}
                className="mt-2 inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
              >
                <Settings2 className="h-3.5 w-3.5" />
                주간 기본 시간표 설정하러 가기
              </Link>
            </div>
          )
        ) : null}

        <div className="flex items-center justify-between pt-2">
          <Link
            href="/settings#weekly-template"
            onClick={onClose}
            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:underline"
          >
            시간표 편집하기
          </Link>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              취소
            </Button>
            <Button disabled={!canApply || applying} onClick={handleConfirm}>
              {applying ? "적용 중..." : "시간표 적용"}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
