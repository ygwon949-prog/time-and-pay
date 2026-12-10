export const APP_CONFIG = {
  name: "Time & Pay",
  tagline: "24시간 일과 위에 소비 시점을 기록하세요",
  description: "일과·지출 결합형 개인 소비 트래커",
} as const;

export interface NavItem {
  label: string;
  mobileLabel: string;
  href: "/dashboard" | "/monthly" | "/budgets" | "/settings";
  icon: "clock" | "chart" | "wallet" | "settings";
}

export const NAV_ITEMS: NavItem[] = [
  { label: "일간 타임라인", mobileLabel: "타임라인", href: "/dashboard", icon: "clock" },
  { label: "월간 통계", mobileLabel: "월간 통계", href: "/monthly", icon: "chart" },
  { label: "예산 관리", mobileLabel: "예산", href: "/budgets", icon: "wallet" },
  { label: "설정", mobileLabel: "설정", href: "/settings", icon: "settings" },
];
