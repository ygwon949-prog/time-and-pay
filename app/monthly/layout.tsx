import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "월간 통계",
  description:
    "1~31일 일별 활동 누적 막대, 활동·카테고리 소비 비중 도넛 차트, 24시간 소비 집중도 분석으로 한 달 소비 리듬과 예산 현황을 확인하세요.",
  path: "/monthly",
  keywords: [
    "월간 소비 통계",
    "일별 지출 그래프",
    "활동별 소비 비중",
    "24시간 소비 집중도",
    "월간 가계부 분석",
    "소비 패턴 진단",
  ],
  indexable: false,
});

export default function MonthlyLayout({ children }: LayoutProps<"/monthly">) {
  return children;
}
