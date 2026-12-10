import { createDefaultPresets } from "@/constants/categories";
import { addDays, addMonths, getDayOfWeek } from "@/lib/date";
import { matchExpenseActivity } from "@/lib/domain";
import type {
  DailyReflection,
  ExpenseCategory,
  ExpensePin,
  MonthlyBudget,
  QuickPreset,
  ReflectionMood,
  RoutineActivityType,
  RoutineBlock,
} from "@/types";

export interface DemoDataset {
  anchorDate: string;
  routines: RoutineBlock[];
  expenses: ExpensePin[];
  budgets: MonthlyBudget[];
  presets: QuickPreset[];
  reflections: DailyReflection[];
}

function createSeededRandom(seedStr: string): () => number {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

interface ExpenseTemplate {
  minute: number;
  title: string;
  amount: number;
  category: ExpenseCategory;
  memo?: string;
}

const WEEKDAY_REFLECTIONS: Array<{ content: string; mood: ReflectionMood }> = [
  { content: "과제하다가 간식비가 조금 늘었지만 집중이 잘 된 하루!", mood: "neutral" },
  { content: "점심 학식으로 아끼고 저녁엔 러닝까지 완료. 예산 페이스 좋다.", mood: "good" },
  { content: "커피를 두 잔 마셨더니 카페 지출이 살짝 커졌다. 내일은 텀블러 챙기기.", mood: "bad" },
  { content: "팀 프로젝트 미팅 덕분에 저녁 외식이 생겼지만 보람찼다.", mood: "good" },
  { content: "불필요한 충동 구매 없이 계획한 일과대로 깔끔하게 마무리.", mood: "good" },
  { content: "이동 중에 편의점 간식을 샀다. 소액 지출이 쌓이지 않게 주의!", mood: "neutral" },
];

const WEEKEND_REFLECTIONS: Array<{ content: string; mood: ReflectionMood }> = [
  { content: "주말 외출 모임에서 식비가 좀 나갔지만 기분 전환 제대로 했다.", mood: "good" },
  { content: "집에서 푹 쉬면서 밀린 정리와 독서. 무지출에 가까운 알찬 주말!", mood: "good" },
  { content: "쇼핑으로 생활용품과 옷을 한 번에 구매했다. 다음 주는 카페비 줄이기.", mood: "neutral" },
];

/**
 * 오늘 날짜 기준 최근 30일 치 결정론적(deterministic) 가상 데이터셋을 생성합니다. (PRD FR-02.2)
 */
export function generateSampleDataset(anchorDate: string): DemoDataset {
  const rand = createSeededRandom(`time-and-pay-v1-${anchorDate}`);
  const baseTs = 1765324800000;
  const routines: RoutineBlock[] = [];
  const expenses: ExpensePin[] = [];
  const reflections: DailyReflection[] = [];

  for (let offset = -29; offset <= 0; offset++) {
    const date = addDays(anchorDate, offset);
    const dow = getDayOfWeek(date);
    const isWeekend = dow === "sat" || dow === "sun";
    const dayIndex = offset + 30;
    const dayRoutines: RoutineBlock[] = [];

    const pushRoutine = (
      idx: number,
      startMinute: number,
      endMinute: number,
      activityType: RoutineActivityType,
      title: string,
      memo?: string,
    ) => {
      const block: RoutineBlock = {
        id: `demo-rt-${date}-${idx}`,
        date,
        startMinute,
        endMinute,
        activityType,
        title,
        memo,
        createdAt: baseTs + dayIndex * 1000 + idx,
        updatedAt: baseTs + dayIndex * 1000 + idx,
      };
      dayRoutines.push(block);
      routines.push(block);
    };

    if (!isWeekend) {
      pushRoutine(1, 0, 420, "sleep", "수면");
      pushRoutine(2, 480, 540, "commute", "등교 · 출근 이동");
      const morningType: RoutineActivityType = rand() > 0.35 ? "study" : "work";
      pushRoutine(
        3,
        540,
        720,
        morningType,
        morningType === "study" ? "오전 전공 수업 · 과제" : "오전 스프린트 업무",
      );
      pushRoutine(4, 720, 780, "meal", "점심 식사");
      const afternoonType: RoutineActivityType = rand() > 0.3 ? "study" : "work";
      pushRoutine(
        5,
        810,
        1020,
        afternoonType,
        afternoonType === "study" ? "도서관 집중 공부" : "팀 프로젝트 협업",
      );

      if (rand() > 0.45) {
        pushRoutine(6, 1080, 1140, "exercise", rand() > 0.5 ? "저녁 러닝" : "헬스장 웨이트");
      } else {
        pushRoutine(6, 1080, 1200, "outing", "친구와 저녁 모임");
      }
      pushRoutine(7, 1230, 1350, "rest", "독서 · 유튜브 휴식");
    } else {
      pushRoutine(1, 0, 540, "sleep", "주말 꿀잠");
      pushRoutine(2, 630, 720, "meal", "브런치 식사");
      if (rand() > 0.35) {
        pushRoutine(3, 810, 1050, "outing", "주말 외출 · 카페 투어");
      } else {
        pushRoutine(3, 840, 1020, "study", "주말 개인 프로젝트");
      }
      if (rand() > 0.45) {
        pushRoutine(4, 1080, 1140, "exercise", "산책 · 스트레칭");
      }
      pushRoutine(5, 1170, 1350, "rest", "영화 감상 · 휴식");
    }

    // Generate natural expenses for this date
    const dayExpenseDrafts: ExpenseTemplate[] = [];
    if (!isWeekend) {
      dayExpenseDrafts.push({
        minute: 505,
        title: "대중교통 (지하철)",
        amount: 1500,
        category: "transport",
      });
      if (rand() > 0.22) {
        dayExpenseDrafts.push({
          minute: 525,
          title: rand() > 0.35 ? "아이스 아메리카노" : "카페라떼",
          amount: rand() > 0.35 ? 4500 : 5200,
          category: "cafe",
        });
      }
      dayExpenseDrafts.push({
        minute: 735,
        title: rand() > 0.4 ? "점심 학식 · 덮밥" : "제육볶음 정식",
        amount: rand() > 0.4 ? 8500 : 10500,
        category: "food",
      });
      if (rand() > 0.52) {
        dayExpenseDrafts.push({
          minute: 915,
          title: rand() > 0.5 ? "편의점 간식" : "디카페인 커피",
          amount: rand() > 0.5 ? 3200 : 4800,
          category: "cafe",
        });
      }
      const hasOuting = dayRoutines.some((r) => r.activityType === "outing");
      if (hasOuting) {
        dayExpenseDrafts.push({
          minute: 1120,
          title: "저녁 모임 식사",
          amount: 18000 + Math.floor(rand() * 4) * 3000,
          category: "food",
        });
      } else if (rand() > 0.55) {
        dayExpenseDrafts.push({
          minute: 1135,
          title: "이온음료 · 프로틴",
          amount: 2800,
          category: "cafe",
        });
      }
    } else {
      dayExpenseDrafts.push({
        minute: 675,
        title: "주말 브런치",
        amount: 14500,
        category: "food",
      });
      if (rand() > 0.3) {
        dayExpenseDrafts.push({
          minute: 870,
          title: "핸드드립 커피 & 케이크",
          amount: 11500,
          category: "cafe",
        });
      }
      if (rand() > 0.55) {
        dayExpenseDrafts.push({
          minute: 960,
          title: rand() > 0.5 ? "영화 예매" : "전공·교양 도서",
          amount: rand() > 0.5 ? 15000 : 21000,
          category: "culture",
        });
      }
    }

    // Periodic shopping / living / fixed bills on specific days of month
    const dayOfMonth = Number(date.slice(8, 10));
    if (dayOfMonth === 1) {
      dayExpenseDrafts.push({
        minute: 600,
        title: "통신비 · OTT 구독",
        amount: 49000,
        category: "fixed",
      });
    } else if (dayOfMonth === 6) {
      dayExpenseDrafts.push({
        minute: 930,
        title: "참고서 · 문구류 구매",
        amount: 24000,
        category: "shopping",
      });
    } else if (dayOfMonth === 10 || offset === 0) {
      // Make today feel lively & realistic
      if (offset === 0) {
        dayExpenseDrafts.push({
          minute: 915,
          title: "참고서 구매",
          amount: 22000,
          category: "shopping",
          memo: "전공 과제 참고용",
        });
      }
    } else if (dayOfMonth === 14) {
      dayExpenseDrafts.push({
        minute: 1000,
        title: "생필품 · 마트 장보기",
        amount: 34500,
        category: "living",
      });
    } else if (dayOfMonth === 21) {
      dayExpenseDrafts.push({
        minute: 880,
        title: "러닝화 · 운동복 구매",
        amount: 68000,
        category: "shopping",
      });
    }

    dayExpenseDrafts.forEach((draft, eIdx) => {
      const { activityType } = matchExpenseActivity(draft.minute, dayRoutines);
      expenses.push({
        id: `demo-exp-${date}-${eIdx}`,
        date,
        minute: draft.minute,
        title: draft.title,
        amount: draft.amount,
        expenseCategory: draft.category,
        linkedActivityType: activityType,
        isActivityOverridden: false,
        memo: draft.memo,
        createdAt: baseTs + dayIndex * 1000 + 50 + eIdx,
        updatedAt: baseTs + dayIndex * 1000 + 50 + eIdx,
      });
    });

    // Reflections on ~65% of days + always today
    if (offset === 0 || rand() > 0.35) {
      const pool = isWeekend ? WEEKEND_REFLECTIONS : WEEKDAY_REFLECTIONS;
      const picked = pool[Math.floor(rand() * pool.length)];
      reflections.push({
        date,
        content:
          offset === 0
            ? "과제하다가 참고서 지출이 조금 늘었지만 집중이 잘 된 하루. 내일은 커피 1잔으로 줄이기!"
            : picked.content,
        mood: offset === 0 ? "neutral" : picked.mood,
        updatedAt: baseTs + dayIndex * 1000 + 200,
      });
    }
  }

  const currentMonth = anchorDate.slice(0, 7);
  const prevMonth = addMonths(currentMonth, -1);

  const budgets: MonthlyBudget[] = [
    {
      month: prevMonth,
      totalBudget: 800000,
      categoryBudgets: {
        food: 280000,
        cafe: 90000,
        transport: 70000,
        shopping: 140000,
        culture: 60000,
        living: 80000,
        fixed: 60000,
      },
      updatedAt: baseTs,
    },
    {
      month: currentMonth,
      totalBudget: 800000,
      categoryBudgets: {
        food: 300000,
        cafe: 80000,
        transport: 60000,
        shopping: 150000,
        culture: 70000,
        living: 80000,
        fixed: 60000,
      },
      updatedAt: baseTs + 1000,
    },
  ];

  const presets = createDefaultPresets(baseTs);

  return {
    anchorDate,
    routines,
    expenses,
    budgets,
    presets,
    reflections,
  };
}
