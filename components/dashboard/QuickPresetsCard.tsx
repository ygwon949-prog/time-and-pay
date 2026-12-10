"use client";

import { useState } from "react";
import Link from "next/link";
import { Settings2, Zap } from "lucide-react";
import { ACTIVITY_TYPES } from "@/constants/categories";
import { ActivityIcon, ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { Card } from "@/components/ui/Card";
import { cn, formatCurrency, formatDuration } from "@/lib/utils";
import type { QuickPreset } from "@/types";

interface QuickPresetsCardProps {
  presets: QuickPreset[];
  onTrigger: (preset: QuickPreset) => Promise<void>;
  variant?: "card" | "strip";
}

export function QuickPresetsCard({
  presets,
  onTrigger,
  variant = "card",
}: QuickPresetsCardProps) {
  const [filter, setFilter] = useState<"all" | "expense" | "routine">("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = presets.filter((p) => (filter === "all" ? true : p.kind === filter));

  const handleClick = async (preset: QuickPreset) => {
    setBusyId(preset.id);
    try {
      await onTrigger(preset);
    } finally {
      setBusyId(null);
    }
  };

  // Mobile horizontal 1-line strip (DESIGN.md 4.5)
  if (variant === "strip") {
    return (
      <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
          <Zap className="h-3 w-3 text-[var(--accent-primary)]" />
          빠른 등록
        </span>
        {presets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            disabled={busyId === preset.id}
            onClick={() => void handleClick(preset)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-transform active:scale-95 cursor-pointer",
              preset.kind === "expense"
                ? "border-[var(--pin-border)] bg-[var(--pin-bg)] text-[var(--pin-text)]"
                : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)]",
            )}
          >
            {preset.kind === "expense" && preset.expenseCategory ? (
              <ExpenseCategoryIcon category={preset.expenseCategory} className="h-3 w-3" />
            ) : preset.activityType ? (
              <ActivityIcon type={preset.activityType} className="h-3 w-3" />
            ) : null}
            <span>{preset.label}</span>
            <span className="font-semibold tabular-nums">
              {preset.kind === "expense" && preset.amount
                ? formatCurrency(preset.amount)
                : preset.durationMinutes
                  ? formatDuration(preset.durationMinutes)
                  : ""}
            </span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Zap className="h-4 w-4 text-[var(--accent-primary)]" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            빠른 입력 프리셋
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-lg bg-[var(--bg-subtle)] p-0.5 text-[11px] font-medium">
            {(
              [
                { id: "all", label: "전체" },
                { id: "expense", label: "지출" },
                { id: "routine", label: "일과" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "rounded-md px-2 py-0.5 transition-colors cursor-pointer",
                  filter === f.id
                    ? "bg-[var(--bg-card)] font-semibold text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)]",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Link
            href="/settings#presets"
            aria-label="프리셋 관리"
            title="프리셋 편집"
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <Settings2 className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-xl bg-[var(--bg-subtle)] px-3 py-4 text-center text-xs text-[var(--text-muted)]">
          등록된 프리셋이 없습니다. 설정에서 추가해 보세요.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {filtered.map((preset) => {
            const isExp = preset.kind === "expense";
            const actMeta = preset.activityType ? ACTIVITY_TYPES[preset.activityType] : null;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={busyId === preset.id}
                onClick={() => void handleClick(preset)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all active:scale-95 disabled:opacity-50 cursor-pointer",
                  isExp
                    ? "border-[var(--pin-border)] bg-[var(--pin-bg)] text-[var(--pin-text)] hover:opacity-90"
                    : "border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]",
                )}
                style={
                  !isExp && actMeta
                    ? {
                        backgroundColor: actMeta.bgVar,
                        color: actMeta.fgVar,
                        borderColor: "transparent",
                      }
                    : undefined
                }
              >
                {isExp && preset.expenseCategory ? (
                  <ExpenseCategoryIcon category={preset.expenseCategory} className="h-3 w-3 shrink-0" />
                ) : preset.activityType ? (
                  <ActivityIcon type={preset.activityType} className="h-3 w-3 shrink-0" />
                ) : null}
                <span>{preset.label}</span>
                <span className="font-semibold tabular-nums opacity-90">
                  {isExp && preset.amount
                    ? formatCurrency(preset.amount)
                    : preset.durationMinutes
                      ? formatDuration(preset.durationMinutes)
                      : ""}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
