import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata({
  title: "설정",
  description:
    "요일별 주간 기본 타임라인 템플릿, 1클릭 빠른 입력 프리셋, 라이트·다크 테마 및 Excel 호환 CSV·JSON 데이터 백업을 관리하세요.",
  path: "/settings",
  keywords: [
    "주간 기본 시간표",
    "빠른 입력 프리셋 설정",
    "가계부 CSV 내보내기",
    "JSON 데이터 백업",
    "다크 모드 설정",
  ],
  indexable: false,
});

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return children;
}
