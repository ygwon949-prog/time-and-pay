"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, Info, Wallet } from "lucide-react";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LIST } from "@/constants/categories";
import { AppShell } from "@/components/layout/AppShell";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { ExpenseCategoryIcon } from "@/components/ui/ActivityIcon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { formatMonthDisplay, isValidYM } from "@/lib/date";
import { getBudgetUsage, resolveEffectiveBudget } from "@/lib/domain";
import { cn, formatCurrency } from "@/lib/utils";
import type { ExpenseCategory, ExpensePin, MonthlyBudget } from "@/types";

function formatNumber(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  return Number(digits).toLocaleString("ko-KR");
}

function parseNumber(text: string): number {
  const digits = text.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function BudgetsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { repository, today, dataVersion } = useAppSession();
  const { showToast } = useToast();

  const queryMonth = searchParams.get("month");
  const selectedMonth = isValidYM(queryMonth) ? queryMonth : today.slice(0, 7);

  const [allBudgets, setAllBudgets] = useState<MonthlyBudget[]>([]);
  const [monthExpenses, setMonthExpenses] = useState<ExpensePin[]>([]);
  const [totalText, setTotalText] = useState("");
  const [catTexts, setCatTexts] = useState<Record<ExpenseCategory, string>>({
    food: "",
    cafe: "",
    transport: "",
    shopping: "",
    culture: "",
    living: "",
    fixed: "",
    etc: "",
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!repository || !selectedMonth) return;
    const [budgets, expenses] = await Promise.all([
      repository.getBudgets(),
      repository.getExpensesByMonth(selectedMonth),
    ]);
    setAllBudgets(budgets);
    setMonthExpenses(expenses);

    const { budget } = resolveEffectiveBudget(selectedMonth, budgets);
    setTotalText(budget && budget.totalBudget > 0 ? budget.totalBudget.toLocaleString("ko-KR") : "");
    const nextCats = {} as Record<ExpenseCategory, string>;
    for (const cat of EXPENSE_CATEGORY_LIST) {
      const val = budget?.categoryBudgets[cat];
      nextCats[cat] = val && val > 0 ? val.toLocaleString("ko-KR") : "";
    }
    setCatTexts(nextCats);
  }, [repository, selectedMonth]);

  useEffect(() => {
    if (!repository || !selectedMonth) return;
    let cancelled = false;
    Promise.all([
      repository.getBudgets(),
      repository.getExpensesByMonth(selectedMonth),
    ]).then(([budgets, expenses]) => {
      if (cancelled) return;
      setAllBudgets(budgets);
      setMonthExpenses(expenses);

      const { budget } = resolveEffectiveBudget(selectedMonth, budgets);
      setTotalText(
        budget && budget.totalBudget > 0 ? budget.totalBudget.toLocaleString("ko-KR") : "",
      );
      const nextCats = {} as Record<ExpenseCategory, string>;
      for (const cat of EXPENSE_CATEGORY_LIST) {
        const val = budget?.categoryBudgets[cat];
        nextCats[cat] = val && val > 0 ? val.toLocaleString("ko-KR") : "";
      }
      setCatTexts(nextCats);
    });
    return () => {
      cancelled = true;
    };
  }, [repository, selectedMonth, dataVersion]);

  const { isInherited, inheritedFrom } = useMemo(
    () => resolveEffectiveBudget(selectedMonth, allBudgets),
    [selectedMonth, allBudgets],
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses],
  );

  const categorySpendMap = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const e of monthExpenses) {
      map.set(e.expenseCategory, (map.get(e.expenseCategory) ?? 0) + e.amount);
    }
    return map;
  }, [monthExpenses]);

  const parsedTotal = parseNumber(totalText);
  const categorySum = useMemo(
    () =>
      EXPENSE_CATEGORY_LIST.reduce((sum, cat) => sum + parseNumber(catTexts[cat] ?? ""), 0),
    [catTexts],
  );
  const categoryOverflow = parsedTotal > 0 ? categorySum - parsedTotal : 0;
  const liveTotalUsage = getBudgetUsage(totalSpent, parsedTotal);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!repository || !selectedMonth) return;

    const categoryBudgets: Partial<Record<ExpenseCategory, number>> = {};
    for (const cat of EXPENSE_CATEGORY_LIST) {
      const val = parseNumber(catTexts[cat] ?? "");
      if (val > 0) {
        categoryBudgets[cat] = val;
      }
    }

    setSaving(true);
    try {
      await repository.saveBudget({
        month: selectedMonth,
        totalBudget: parsedTotal,
        categoryBudgets,
        updatedAt: Date.now(),
      });
      await loadData();
      showToast({
        message: `${formatMonthDisplay(selectedMonth)} 예산이 저장되었습니다.`,
        tone: "success",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      dateNav={
        selectedMonth
          ? {
              mode: "month",
              value: selectedMonth,
              onChange: (next) => router.replace(`/budgets?month=${next}`, { scroll: false }),
            }
          : undefined
      }
    >
      <form onSubmit={handleSave} className="space-y-4 lg:space-y-5">
        {/* Auto-carryover info banner (PRD FR-06.2) */}
        {isInherited && inheritedFrom ? (
          <div className="flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3 text-xs font-medium text-blue-900 dark:border-blue-900/70 dark:bg-blue-950/40 dark:text-blue-200">
            <Info className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <span>
              {formatMonthDisplay(selectedMonth)}에 별도 설정된 예산이 없어 직전 설정 월(
              <strong>{formatMonthDisplay(inheritedFrom)}</strong>) 예산을 기본값으로 불러왔습니다.
              수정 후 저장하면 이번 달에만 독립적으로 적용됩니다.
            </span>
          </div>
        ) : null}

        {/* Top Row: Monthly Total Budget Bento Card */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 lg:gap-5">
          <Card className="p-5 lg:col-span-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-base font-semibold text-[var(--text-primary)]">
                  {formatMonthDisplay(selectedMonth)} 월 총 목표 예산
                </h1>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  월간 전체 소비 상한선을 설정하면 월간 통계에서 잔여 금액과 소진율을 실시간 추적합니다.
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent-primary)]">
                <Wallet className="h-4 w-4" />
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-[var(--text-muted)]">
                  ₩
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={totalText}
                  onChange={(e) => setTotalText(formatNumber(e.target.value))}
                  placeholder="800,000"
                  className="h-12 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] pl-9 pr-4 text-right text-xl font-bold tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
                />
              </div>
              <Button type="submit" disabled={saving} size="lg" className="sm:w-36">
                <Check className="h-4 w-4" />
                {saving ? "저장 중..." : "예산 저장"}
              </Button>
            </div>

            {/* Category Sum Exceeds Total Budget Warning (PRD FR-06.1) */}
            {categoryOverflow > 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                <span>
                  카테고리 예산 합계({formatCurrency(categorySum)})가 월 총 예산을{" "}
                  <strong className="tabular-nums">{formatCurrency(categoryOverflow)}</strong>{" "}
                  초과합니다. (저장은 가능합니다)
                </span>
              </div>
            ) : null}
          </Card>

          {/* Live Status Preview Bento Card */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)]">
                현재 소진 현황 미리보기
              </span>
              {liveTotalUsage.status !== "unset" ? (
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                    liveTotalUsage.status === "exceeded"
                      ? "bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400"
                      : liveTotalUsage.status === "warning"
                        ? "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400"
                        : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400",
                  )}
                >
                  {liveTotalUsage.status === "exceeded"
                    ? "초과"
                    : liveTotalUsage.status === "warning"
                      ? "주의"
                      : "정상"}{" "}
                  · {liveTotalUsage.percentage}%
                </span>
              ) : null}
            </div>

            <div className="my-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">현재 지출액</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-[var(--text-primary)]">
                  {formatCurrency(totalSpent)}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-secondary)]">예상 잔여액</p>
                <p
                  className={cn(
                    "mt-1 text-lg font-bold tabular-nums",
                    liveTotalUsage.status === "exceeded"
                      ? "text-[#EF4444]"
                      : "text-[var(--text-primary)]",
                  )}
                >
                  {liveTotalUsage.status === "unset"
                    ? "미설정"
                    : liveTotalUsage.remaining < 0
                      ? `-${formatCurrency(Math.abs(liveTotalUsage.remaining))}`
                      : formatCurrency(liveTotalUsage.remaining)}
                </p>
              </div>
            </div>

            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, liveTotalUsage.percentage)}%`,
                  backgroundColor:
                    liveTotalUsage.status === "exceeded"
                      ? "var(--status-danger)"
                      : liveTotalUsage.status === "warning"
                        ? "var(--status-warn)"
                        : "var(--status-ok)",
                }}
              />
            </div>
          </Card>
        </div>

        {/* Category Detail Budgets Grid */}
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                지출 카테고리별 세부 예산 (선택)
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                비워둔 카테고리는 세부 한도 없이 지출액만 집계됩니다.
              </p>
            </div>
            <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
              세부 예산 합계: <strong className="text-[var(--text-primary)]">{formatCurrency(categorySum)}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {EXPENSE_CATEGORY_LIST.map((cat) => {
              const meta = EXPENSE_CATEGORIES[cat];
              const spent = categorySpendMap.get(cat) ?? 0;
              const limit = parseNumber(catTexts[cat] ?? "");
              const usage = getBudgetUsage(spent, limit);

              return (
                <div
                  key={cat}
                  className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)]">
                        <ExpenseCategoryIcon category={cat} className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {meta.label}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">{meta.example}</p>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-muted)]">
                      ₩
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      aria-label={`${meta.label} 예산`}
                      value={catTexts[cat] ?? ""}
                      onChange={(e) =>
                        setCatTexts((prev) => ({
                          ...prev,
                          [cat]: formatNumber(e.target.value),
                        }))
                      }
                      placeholder="미설정"
                      className="h-9 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] pl-7 pr-3 text-right text-sm font-semibold tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-[var(--text-secondary)]">
                        지출 {formatCurrency(spent)}
                      </span>
                      {usage.status !== "unset" ? (
                        <span
                          className={cn(
                            "font-semibold",
                            usage.status === "exceeded"
                              ? "text-[#EF4444]"
                              : usage.status === "warning"
                                ? "text-[#F59E0B]"
                                : "text-[#10B981]",
                          )}
                        >
                          {usage.percentage}%
                        </span>
                      ) : null}
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      {usage.status !== "unset" ? (
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, usage.percentage)}%`,
                            backgroundColor:
                              usage.status === "exceeded"
                                ? "var(--status-danger)"
                                : usage.status === "warning"
                                  ? "var(--status-warn)"
                                  : "var(--status-ok)",
                          }}
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </form>
    </AppShell>
  );
}

export default function BudgetsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg-canvas)] p-6">
          <div className="mx-auto max-w-[1360px] animate-pulse space-y-5">
            <div className="h-16 rounded-2xl bg-[var(--bg-card)]" />
            <div className="h-56 rounded-2xl bg-[var(--bg-card)]" />
          </div>
        </div>
      }
    >
      <BudgetsContent />
    </Suspense>
  );
}
