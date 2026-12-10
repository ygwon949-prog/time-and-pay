import {
  ACTIVITY_TYPES,
  EXPENSE_CATEGORIES,
  MOOD_OPTIONS,
} from "@/constants/categories";
import { getDayOfWeek } from "@/lib/date";
import { formatCurrency } from "@/lib/utils";
import type {
  ActivityType,
  DailyReflection,
  ExpenseCategory,
  ExpensePin,
  ReflectionMood,
} from "@/types";

export type InsightKind =
  | "activity-share"
  | "mood-spend"
  | "weekend-vs-weekday"
  | "time-of-day"
  | "top-category"
  | "small-frequent";

export type InsightTone = "accent" | "pin" | "warn" | "positive" | "neutral";

export interface InsightSegment {
  text: string;
  highlight?: boolean;
  tabular?: boolean;
}

export interface SpendingInsight {
  id: InsightKind;
  kind: InsightKind;
  badge: string;
  tone: InsightTone;
  text: string;
  segments: InsightSegment[];
  activityType?: ActivityType;
}

export interface GenerateSpendingInsightsInput {
  month: string; // "YYYY-MM"
  today: string; // "YYYY-MM-DD"
  expenses: ExpensePin[];
  reflections: DailyReflection[];
  maxItems?: number;
}

function buildInsight(
  kind: InsightKind,
  badge: string,
  tone: InsightTone,
  segments: InsightSegment[],
  extra?: { activityType?: ActivityType },
): SpendingInsight {
  return {
    id: kind,
    kind,
    badge,
    tone,
    segments,
    text: segments.map((s) => s.text).join(""),
    ...extra,
  };
}

function getMoodLabel(mood: ReflectionMood): string {
  return MOOD_OPTIONS.find((m) => m.value === mood)?.label ?? mood;
}

function getPeriodLabel(month: string, today: string): string {
  if (today && month === today.slice(0, 7)) {
    return "이번 달";
  }
  const monthNum = Number(month.slice(5, 7));
  return Number.isFinite(monthNum) && monthNum >= 1 && monthNum <= 12
    ? `${monthNum}월`
    : "이번 달";
}

/**
 * 월간 지출(ExpensePin)과 일별 회고(DailyReflection)를 조건문 기반으로 집계해
 * 최대 4개의 한 줄 소비 맥락 인사이트 문구를 생성합니다.
 */
export function generateSpendingInsights({
  month,
  today,
  expenses,
  reflections,
  maxItems = 4,
}: GenerateSpendingInsightsInput): SpendingInsight[] {
  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0);
  if (expenses.length === 0 || totalSpent <= 0) {
    return [];
  }

  const periodLabel = getPeriodLabel(month, today);
  const insights: SpendingInsight[] = [];

  // Daily expense total map for day-level aggregations (mood, weekend vs weekday)
  const dailySpendMap = new Map<string, number>();
  for (const exp of expenses) {
    dailySpendMap.set(exp.date, (dailySpendMap.get(exp.date) ?? 0) + exp.amount);
  }

  // 1. 활동 맥락 비중 (가장 지출이 큰 일과 유형)
  {
    const activityTotals = new Map<ActivityType, number>();
    for (const exp of expenses) {
      activityTotals.set(
        exp.linkedActivityType,
        (activityTotals.get(exp.linkedActivityType) ?? 0) + exp.amount,
      );
    }
    const sorted = Array.from(activityTotals.entries()).sort((a, b) => b[1] - a[1]);
    const top = sorted[0];
    if (top && top[1] > 0) {
      const [code, amount] = top;
      const pct = Math.round((amount / totalSpent) * 100);
      const label = ACTIVITY_TYPES[code].label;

      if (code === "unassigned") {
        insights.push(
          buildInsight(
            "activity-share",
            "일과 맥락",
            "warn",
            [
              { text: `${periodLabel} 지출의 ` },
              { text: `${pct}%`, highlight: true, tabular: true },
              { text: "가 " },
              { text: `'${label}'`, highlight: true },
              { text: " 시간대에 발생했어요." },
            ],
            { activityType: code },
          ),
        );
      } else {
        insights.push(
          buildInsight(
            "activity-share",
            "일과 맥락",
            "accent",
            [
              { text: `${periodLabel} 지출의 ` },
              { text: `${pct}%`, highlight: true, tabular: true },
              { text: "가 " },
              { text: `'${label}'`, highlight: true },
              { text: " 일과 중에 발생했어요." },
            ],
            { activityType: code },
          ),
        );
      }
    }
  }

  // 2. 기분(회고 mood)별 일평균 지출 비교
  {
    const moodStats = new Map<ReflectionMood, { total: number; days: number }>();
    for (const ref of reflections) {
      if (!ref.mood) continue;
      const daySpend = dailySpendMap.get(ref.date) ?? 0;
      const prev = moodStats.get(ref.mood) ?? { total: 0, days: 0 };
      moodStats.set(ref.mood, {
        total: prev.total + daySpend,
        days: prev.days + 1,
      });
    }

    const entries = Array.from(moodStats.entries()).map(([mood, stat]) => ({
      mood,
      avg: stat.total / stat.days,
      days: stat.days,
    }));

    if (entries.length >= 2) {
      const badEntry = entries.find((e) => e.mood === "bad");
      const goodEntry = entries.find((e) => e.mood === "good");

      let pair: [typeof entries[number], typeof entries[number]];
      if (badEntry && goodEntry) {
        pair = badEntry.avg >= goodEntry.avg ? [badEntry, goodEntry] : [goodEntry, badEntry];
      } else {
        const sorted = [...entries].sort((a, b) => b.avg - a.avg);
        pair = [sorted[0], sorted[sorted.length - 1]];
      }

      const [higher, lower] = pair;
      const higherLabel = getMoodLabel(higher.mood);
      const lowerLabel = getMoodLabel(lower.mood);

      if (higher.avg > 0) {
        if (lower.avg > 0) {
          const rawRatio = higher.avg / lower.avg;
          const roundedRatio = Number(rawRatio.toFixed(1));
          const diff = Math.round(higher.avg - lower.avg);
          const tone: InsightTone =
            higher.mood === "bad"
              ? "warn"
              : higher.mood === "good"
                ? "positive"
                : "accent";

          if (roundedRatio >= 1.1) {
            insights.push(
              buildInsight("mood-spend", "감정 소비", tone, [
                { text: "기분이 " },
                { text: `'${higherLabel}'`, highlight: true },
                { text: "이었던 날의 평균 지출이 " },
                { text: `'${lowerLabel}'`, highlight: true },
                { text: "인 날보다 " },
                { text: `${roundedRatio.toFixed(1)}배`, highlight: true, tabular: true },
                { text: " 높아요." },
              ]),
            );
          } else if (diff >= 1000) {
            insights.push(
              buildInsight("mood-spend", "감정 소비", tone, [
                { text: "기분이 " },
                { text: `'${higherLabel}'`, highlight: true },
                { text: "이었던 날의 평균 지출이 " },
                { text: `'${lowerLabel}'`, highlight: true },
                { text: "인 날보다 " },
                { text: formatCurrency(diff), highlight: true, tabular: true },
                { text: " 더 많아요." },
              ]),
            );
          } else {
            insights.push(
              buildInsight("mood-spend", "감정 소비", "positive", [
                { text: "기분이 " },
                { text: `'${higherLabel}'`, highlight: true },
                { text: "인 날과 " },
                { text: `'${lowerLabel}'`, highlight: true },
                { text: "인 날의 하루 평균 지출이 고르게 유지되고 있어요." },
              ]),
            );
          }
        } else {
          insights.push(
            buildInsight(
              "mood-spend",
              "감정 소비",
              higher.mood === "bad" ? "warn" : "neutral",
              [
                { text: "기분이 " },
                { text: `'${lowerLabel}'`, highlight: true },
                { text: "이었던 날은 무지출이었고, " },
                { text: `'${higherLabel}'`, highlight: true },
                { text: "인 날은 평균 " },
                {
                  text: formatCurrency(Math.round(higher.avg)),
                  highlight: true,
                  tabular: true,
                },
                { text: " 지출했어요." },
              ],
            ),
          );
        }
      }
    }
  }

  // 3. 주말(토·일) vs 평일 하루 평균 지출 비교
  {
    let weekdayTotal = 0;
    let weekdayDays = 0;
    let weekendTotal = 0;
    let weekendDays = 0;

    for (const [date, amount] of dailySpendMap.entries()) {
      const dow = getDayOfWeek(date);
      if (dow === "sat" || dow === "sun") {
        weekendTotal += amount;
        weekendDays += 1;
      } else {
        weekdayTotal += amount;
        weekdayDays += 1;
      }
    }

    if (weekdayDays >= 1 && weekendDays >= 1) {
      const weekdayAvg = Math.round(weekdayTotal / weekdayDays);
      const weekendAvg = Math.round(weekendTotal / weekendDays);
      const diff = Math.abs(weekendAvg - weekdayAvg);

      if (diff >= 1000) {
        if (weekendAvg > weekdayAvg) {
          insights.push(
            buildInsight("weekend-vs-weekday", "요일 패턴", "pin", [
              { text: "주말(토·일) 하루 평균 지출이 평일보다 " },
              { text: formatCurrency(diff), highlight: true, tabular: true },
              { text: " 더 많아요." },
            ]),
          );
        } else {
          insights.push(
            buildInsight("weekend-vs-weekday", "요일 패턴", "accent", [
              { text: "평일 하루 평균 지출이 주말(토·일)보다 " },
              { text: formatCurrency(diff), highlight: true, tabular: true },
              { text: " 더 많아요." },
            ]),
          );
        }
      } else {
        insights.push(
          buildInsight("weekend-vs-weekday", "요일 패턴", "positive", [
            { text: "주말(토·일)과 평일의 하루 평균 지출이 " },
            { text: "비슷한 수준", highlight: true },
            { text: "으로 안정적이에요." },
          ]),
        );
      }
    }
  }

  // 4. 시간대 집중도 (새벽 / 오전 / 오후 / 저녁·밤)
  if (expenses.length >= 2) {
    const buckets = [
      { id: "dawn", label: "새벽", range: "00–06시", start: 0, end: 360, amount: 0 },
      { id: "morning", label: "오전", range: "06–12시", start: 360, end: 720, amount: 0 },
      { id: "afternoon", label: "오후", range: "12–18시", start: 720, end: 1080, amount: 0 },
      { id: "evening", label: "저녁·밤", range: "18–24시", start: 1080, end: 1440, amount: 0 },
    ];

    for (const exp of expenses) {
      const found = buckets.find((b) => exp.minute >= b.start && exp.minute < b.end);
      if (found) found.amount += exp.amount;
    }

    buckets.sort((a, b) => b.amount - a.amount);
    const peak = buckets[0];
    const pct = Math.round((peak.amount / totalSpent) * 100);

    if (pct >= 35) {
      insights.push(
        buildInsight("time-of-day", "시간대 집중", "pin", [
          { text: "지출의 " },
          { text: `${pct}%`, highlight: true, tabular: true },
          { text: "가 " },
          { text: `${peak.label}(${peak.range})`, highlight: true },
          { text: " 시간대에 집중되어 있어요." },
        ]),
      );
    }
  }

  // 5. 핵심 카테고리 비중 (보조 인사이트)
  if (insights.length < maxItems && expenses.length >= 2) {
    const catTotals = new Map<ExpenseCategory, number>();
    for (const exp of expenses) {
      catTotals.set(
        exp.expenseCategory,
        (catTotals.get(exp.expenseCategory) ?? 0) + exp.amount,
      );
    }
    const sortedCats = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1]);
    const topCat = sortedCats[0];
    if (topCat && topCat[1] > 0) {
      const pct = Math.round((topCat[1] / totalSpent) * 100);
      if (pct >= 25) {
        const label = EXPENSE_CATEGORIES[topCat[0]].label;
        insights.push(
          buildInsight("top-category", "핵심 카테고리", "neutral", [
            { text: "카테고리 중 " },
            { text: `'${label}'`, highlight: true },
            { text: " 지출이 " },
            { text: `${pct}%`, highlight: true, tabular: true },
            { text: "(" },
            { text: formatCurrency(topCat[1]), highlight: true, tabular: true },
            { text: ")로 가장 커요." },
          ]),
        );
      }
    }
  }

  // 6. 소액 지출 빈도 (보조 인사이트)
  if (insights.length < maxItems && expenses.length >= 4) {
    const smallItems = expenses.filter((e) => e.amount <= 10000);
    const smallRatio = Math.round((smallItems.length / expenses.length) * 100);
    if (smallItems.length >= 3 && smallRatio >= 45) {
      const smallTotal = smallItems.reduce((sum, e) => sum + e.amount, 0);
      insights.push(
        buildInsight("small-frequent", "소액 빈도", "neutral", [
          { text: "1만 원 이하 소액 지출이 " },
          { text: `${smallItems.length}건`, highlight: true, tabular: true },
          { text: "으로 전체 건수의 " },
          { text: `${smallRatio}%`, highlight: true, tabular: true },
          { text: "(" },
          { text: formatCurrency(smallTotal), highlight: true, tabular: true },
          { text: ")를 차지해요." },
        ]),
      );
    }
  }

  return insights.slice(0, maxItems);
}
