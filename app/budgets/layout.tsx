import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "예산 관리",
  description:
    "월 총 목표 예산과 식비·카페·교통 등 8개 카테고리별 세부 한도를 설정하고 실시간 소진율과 초과 경고를 추적하세요.",
  path: "/budgets",
  keywords: [
    "월간 예산 관리",
    "카테고리별 예산",
    "예산 소진율",
    "식비 예산",
    "지출 한도 설정",
    "개인 예산 플래너",
  ],
  indexable: false,
});

export default function BudgetsLayout({ children }: LayoutProps<"/budgets">) {
  return children;
}
