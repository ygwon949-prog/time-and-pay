import type {
  ActivityType,
  DayOfWeek,
  ExpenseCategory,
  QuickPreset,
  ReflectionMood,
  RoutineActivityType,
} from "@/types";

export interface ActivityMeta {
  code: ActivityType;
  label: string;
  bgVar: string;
  fgVar: string;
  chartColor: string;
}

export const ACTIVITY_TYPES: Record<ActivityType, ActivityMeta> = {
  sleep: {
    code: "sleep",
    label: "수면",
    bgVar: "var(--act-sleep-bg)",
    fgVar: "var(--act-sleep-fg)",
    chartColor: "#4F46E5",
  },
  study: {
    code: "study",
    label: "학업",
    bgVar: "var(--act-study-bg)",
    fgVar: "var(--act-study-fg)",
    chartColor: "#2563EB",
  },
  work: {
    code: "work",
    label: "업무",
    bgVar: "var(--act-work-bg)",
    fgVar: "var(--act-work-fg)",
    chartColor: "#7C3AED",
  },
  meal: {
    code: "meal",
    label: "식사",
    bgVar: "var(--act-meal-bg)",
    fgVar: "var(--act-meal-fg)",
    chartColor: "#D97706",
  },
  rest: {
    code: "rest",
    label: "휴식",
    bgVar: "var(--act-rest-bg)",
    fgVar: "var(--act-rest-fg)",
    chartColor: "#059669",
  },
  outing: {
    code: "outing",
    label: "외출·모임",
    bgVar: "var(--act-outing-bg)",
    fgVar: "var(--act-outing-fg)",
    chartColor: "#E11D48",
  },
  exercise: {
    code: "exercise",
    label: "운동",
    bgVar: "var(--act-exercise-bg)",
    fgVar: "var(--act-exercise-fg)",
    chartColor: "#65A30D",
  },
  commute: {
    code: "commute",
    label: "이동·기타",
    bgVar: "var(--act-commute-bg)",
    fgVar: "var(--act-commute-fg)",
    chartColor: "#0284C7",
  },
  unassigned: {
    code: "unassigned",
    label: "일과 외",
    bgVar: "var(--act-unassigned-bg)",
    fgVar: "var(--act-unassigned-fg)",
    chartColor: "#64748B",
  },
};

export const ROUTINE_ACTIVITY_LIST: RoutineActivityType[] = [
  "sleep",
  "study",
  "work",
  "meal",
  "rest",
  "outing",
  "exercise",
  "commute",
];

export const ALL_ACTIVITY_LIST: ActivityType[] = [
  ...ROUTINE_ACTIVITY_LIST,
  "unassigned",
];

export interface ExpenseCategoryMeta {
  code: ExpenseCategory;
  label: string;
  example: string;
  chartColor: string;
}

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, ExpenseCategoryMeta> = {
  food: {
    code: "food",
    label: "식비",
    example: "학식, 점심, 저녁, 배달",
    chartColor: "#F97316",
  },
  cafe: {
    code: "cafe",
    label: "카페·간식",
    example: "커피, 디저트, 편의점",
    chartColor: "#EC4899",
  },
  transport: {
    code: "transport",
    label: "교통비",
    example: "버스, 지하철, 택시",
    chartColor: "#0EA5E9",
  },
  shopping: {
    code: "shopping",
    label: "쇼핑",
    example: "의류, 잡화 구매",
    chartColor: "#8B5CF6",
  },
  culture: {
    code: "culture",
    label: "문화·여가",
    example: "영화, 도서, 게임, 취미",
    chartColor: "#14B8A6",
  },
  living: {
    code: "living",
    label: "생활·생필품",
    example: "마트, 약국, 생필품",
    chartColor: "#84CC16",
  },
  fixed: {
    code: "fixed",
    label: "고정비·구독",
    example: "통신비, OTT, 월세, 공과금",
    chartColor: "#6366F1",
  },
  etc: {
    code: "etc",
    label: "기타",
    example: "경조사, 미분류 지출",
    chartColor: "#64748B",
  },
};

export const EXPENSE_CATEGORY_LIST: ExpenseCategory[] = [
  "food",
  "cafe",
  "transport",
  "shopping",
  "culture",
  "living",
  "fixed",
  "etc",
];

export interface DayOfWeekMeta {
  code: DayOfWeek;
  shortLabel: string;
  fullLabel: string;
  jsDay: number; // 0 = Sun, 1 = Mon ... 6 = Sat
}

export const DAYS_OF_WEEK: DayOfWeekMeta[] = [
  { code: "mon", shortLabel: "월", fullLabel: "월요일", jsDay: 1 },
  { code: "tue", shortLabel: "화", fullLabel: "화요일", jsDay: 2 },
  { code: "wed", shortLabel: "수", fullLabel: "수요일", jsDay: 3 },
  { code: "thu", shortLabel: "목", fullLabel: "목요일", jsDay: 4 },
  { code: "fri", shortLabel: "금", fullLabel: "금요일", jsDay: 5 },
  { code: "sat", shortLabel: "토", fullLabel: "토요일", jsDay: 6 },
  { code: "sun", shortLabel: "일", fullLabel: "일요일", jsDay: 0 },
];

export const DAY_OF_WEEK_MAP: Record<DayOfWeek, DayOfWeekMeta> = DAYS_OF_WEEK.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<DayOfWeek, DayOfWeekMeta>,
);

export const MOOD_OPTIONS: Array<{ value: ReflectionMood; label: string; emoji: string }> = [
  { value: "good", label: "만족", emoji: "😊" },
  { value: "neutral", label: "보통", emoji: "🙂" },
  { value: "bad", label: "아쉬움", emoji: "😅" },
];

export function createDefaultPresets(now = 1700000000000): QuickPreset[] {
  return [
    {
      id: "preset-exp-americano",
      kind: "expense",
      label: "아메리카노",
      order: 0,
      amount: 4500,
      expenseCategory: "cafe",
      defaultMinute: 520,
      createdAt: now,
    },
    {
      id: "preset-exp-transit",
      kind: "expense",
      label: "대중교통",
      order: 1,
      amount: 1500,
      expenseCategory: "transport",
      defaultMinute: 500,
      createdAt: now,
    },
    {
      id: "preset-exp-lunch",
      kind: "expense",
      label: "점심 식사",
      order: 2,
      amount: 10000,
      expenseCategory: "food",
      defaultMinute: 740,
      createdAt: now,
    },
    {
      id: "preset-exp-snack",
      kind: "expense",
      label: "편의점 간식",
      order: 3,
      amount: 3000,
      expenseCategory: "cafe",
      defaultMinute: 930,
      createdAt: now,
    },
    {
      id: "preset-rt-study",
      kind: "routine",
      label: "집중 학업",
      order: 4,
      activityType: "study",
      durationMinutes: 120,
      defaultStartMinute: 540,
      createdAt: now,
    },
    {
      id: "preset-rt-meal",
      kind: "routine",
      label: "식사 시간",
      order: 5,
      activityType: "meal",
      durationMinutes: 60,
      defaultStartMinute: 720,
      createdAt: now,
    },
    {
      id: "preset-rt-rest",
      kind: "routine",
      label: "휴식",
      order: 6,
      activityType: "rest",
      durationMinutes: 60,
      defaultStartMinute: 1200,
      createdAt: now,
    },
    {
      id: "preset-rt-exercise",
      kind: "routine",
      label: "운동",
      order: 7,
      activityType: "exercise",
      durationMinutes: 60,
      defaultStartMinute: 1080,
      createdAt: now,
    },
  ];
}
