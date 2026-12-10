import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "일간 타임라인",
  description:
    "24시간 세로형 일과 블록 위에 지출 핀을 기록하고, 시간 기반 자동 매칭·1클릭 프리셋·일일 예산 페이스메이커로 하루 소비를 실시간 관리하세요.",
  path: "/dashboard",
  keywords: [
    "일간 타임라인",
    "24시간 일과표",
    "지출 핀",
    "일일 예산 페이스메이커",
    "빠른 입력 프리셋",
    "일별 회고",
  ],
  indexable: false,
});

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return children;
}
