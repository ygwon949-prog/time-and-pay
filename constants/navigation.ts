export const APP_CONFIG = {
  name: "Time & Pay",
  description: "근무 시간 기록 및 급여 관리 애플리케이션",
} as const;

export interface NavItem {
  label: string;
  href: string;
}

export const NAV_ITEMS: NavItem[] = [
  { label: "홈", href: "/" },
];
