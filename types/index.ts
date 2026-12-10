export type ActivityType =
  | "sleep"
  | "study"
  | "work"
  | "meal"
  | "rest"
  | "outing"
  | "exercise"
  | "commute"
  | "unassigned";

export type RoutineActivityType = Exclude<ActivityType, "unassigned">;

export type ExpenseCategory =
  | "food"
  | "cafe"
  | "transport"
  | "shopping"
  | "culture"
  | "living"
  | "fixed"
  | "etc";

export interface RoutineBlock {
  id: string;
  date: string; // "YYYY-MM-DD"
  startMinute: number; // 0 ~ 1425 (15분 스냅 기준, 0 = 00:00)
  endMinute: number; // 15 ~ 1440 (1440 = 24:00)
  activityType: RoutineActivityType;
  title: string;
  memo?: string;
  splitGroupId?: string; // 자정 분할 시 당일·익일 블록 연결 ID
  createdAt: number;
  updatedAt: number;
}

export interface ExpensePin {
  id: string;
  date: string; // "YYYY-MM-DD"
  minute: number; // 0 ~ 1439
  title: string;
  amount: number; // 원 단위 양의 정수
  expenseCategory: ExpenseCategory;
  linkedActivityType: ActivityType; // 자동 매칭 또는 수동 지정된 활동 유형
  isActivityOverridden: boolean; // 수동 오버라이드 여부
  memo?: string;
  createdAt: number;
  updatedAt: number;
}

export interface QuickPreset {
  id: string;
  kind: "routine" | "expense";
  label: string;
  order: number;
  // routine 전용
  activityType?: RoutineActivityType;
  durationMinutes?: number; // 기본 소요 시간 (예: 60)
  defaultStartMinute?: number; // 선택적 기본 시각
  // expense 전용
  amount?: number;
  expenseCategory?: ExpenseCategory;
  defaultMinute?: number;
  createdAt: number;
}

export interface MonthlyBudget {
  month: string; // "YYYY-MM" (문서 ID로 사용)
  totalBudget: number; // 0 이상 정수
  categoryBudgets: Partial<Record<ExpenseCategory, number>>;
  updatedAt: number;
}

export type ReflectionMood = "good" | "neutral" | "bad";

export interface DailyReflection {
  date: string; // "YYYY-MM-DD" (문서 ID로 사용)
  content: string; // 최대 300자
  mood?: ReflectionMood;
  updatedAt: number;
}

export type DayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export interface TemplateRoutineSlot {
  id: string;
  startMinute: number; // 0 ~ 1425 (15분 스냅 기준)
  endMinute: number; // 15 ~ 1440
  activityType: RoutineActivityType;
  title: string;
  memo?: string;
}

export interface WeeklyRoutineTemplate {
  dayOfWeek: DayOfWeek; // 문서 ID로 사용 ("mon" ~ "sun")
  slots: TemplateRoutineSlot[]; // 동일 요일 내 시간 겹침 불가
  updatedAt: number;
}

export type ThemeMode = "light" | "dark" | "system";

export interface UserProfile {
  uid: string;
  email: string | null;
  username: string;
  photoURL: string | null;
  createdAt?: number;
  updatedAt?: number;
}

export interface AppUser {
  uid: string;
  email: string | null;
  username: string;
  displayName: string | null;
  photoURL: string | null;
  authPhotoURL: string | null;
  isDemo: boolean;
}

export interface ExportDataset {
  version: string;
  exportedAt: string;
  scope: "month" | "all";
  month?: string;
  routines: RoutineBlock[];
  expenses: ExpensePin[];
  budgets: MonthlyBudget[];
  presets: QuickPreset[];
  weeklyTemplates: WeeklyRoutineTemplate[];
  reflections: DailyReflection[];
}

export interface ToastAction {
  label: string;
  onClick: () => void | Promise<void>;
}

export interface ToastItem {
  id: string;
  message: string;
  tone?: "default" | "error" | "success" | "warning";
  action?: ToastAction;
  secondaryAction?: ToastAction;
}
