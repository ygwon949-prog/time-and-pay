"use client";

import { useState } from "react";
import { Check, Trash2 } from "lucide-react";
import { MOOD_OPTIONS } from "@/constants/categories";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import type { DailyReflection, ReflectionMood } from "@/types";

interface DailyReflectionCardProps {
  date: string;
  reflection: DailyReflection | null;
  onSave: (content: string, mood?: ReflectionMood) => Promise<void>;
  onDelete: () => Promise<void>;
}

export function DailyReflectionCard({
  reflection,
  onSave,
  onDelete,
}: DailyReflectionCardProps) {
  const [content, setContent] = useState(reflection?.content ?? "");
  const [mood, setMood] = useState<ReflectionMood | undefined>(reflection?.mood);
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const isDirty =
    content.trim() !== (reflection?.content ?? "") || mood !== reflection?.mood;

  const commitSave = async (nextContent: string, nextMood?: ReflectionMood) => {
    const trimmed = nextContent.trim();
    if (!trimmed && !nextMood) {
      if (reflection) {
        await onDelete();
      }
      return;
    }
    setSaving(true);
    try {
      await onSave(trimmed, nextMood);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1800);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            오늘의 한 줄 회고
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            하루의 소비와 일과 패턴을 짧게 기록해 보세요 (최대 300자)
          </p>
        </div>

        {/* 3 Mood Tags (DESIGN.md 4.3) */}
        <div className="flex items-center gap-1.5">
          {MOOD_OPTIONS.map((opt) => {
            const selected = mood === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  const nextMood = selected ? undefined : opt.value;
                  setMood(nextMood);
                  void commitSave(content, nextMood);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  selected
                    ? "border-[var(--accent-primary)] bg-blue-50 text-[var(--accent-primary)] font-semibold dark:bg-blue-950/60"
                    : "border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <span>{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <textarea
            rows={2}
            maxLength={300}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onBlur={() => {
              if (isDirty) void commitSave(content, mood);
            }}
            placeholder="예: 과제하다가 간식비가 조금 늘었지만 집중이 잘 된 하루!"
            className="w-full resize-none rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
          />
          <span className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] tabular-nums text-[var(--text-muted)]">
            {content.length}/300
          </span>
        </div>

        <div className="flex items-center justify-end gap-1.5">
          {reflection ? (
            <Button
              variant="ghost"
              size="sm"
              aria-label="회고 삭제"
              onClick={() => void onDelete()}
              className="text-[var(--text-muted)] hover:text-red-500"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          ) : null}
          <Button
            size="sm"
            variant={savedFlag ? "secondary" : "primary"}
            disabled={saving || (!isDirty && !savedFlag)}
            onClick={() => void commitSave(content, mood)}
          >
            {savedFlag ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                저장됨
              </>
            ) : saving ? (
              "저장 중..."
            ) : (
              "저장"
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}
