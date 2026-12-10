import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/LandingPage";
import { LANDING_FAQS } from "@/constants/landing";
import {
  createPageMetadata,
  DEFAULT_TITLE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";

const HOME_DESCRIPTION =
  "하루 24시간 일과 타임라인 위에 지출 핀을 꽂아 언제·어떤 활동 중에 소비하는지 직관적으로 파악하세요. 가입 없는 30일 샘플 체험, 1클릭 프리셋, 월간 예산·24시간 집중도 분석을 무료로 제공합니다.";

export const metadata: Metadata = createPageMetadata({
  title: DEFAULT_TITLE,
  absoluteTitle: true,
  description: HOME_DESCRIPTION,
  path: "/",
  keywords: [
    "무료 가계부",
    "시간표 소비 트래커",
    "24시간 일과 지출 기록",
    "30일 샘플 체험",
    "1클릭 지출 프리셋",
    "활동별 소비 분석",
  ],
  indexable: true,
});

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: HOME_DESCRIPTION,
      inLanguage: "ko-KR",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      url: SITE_URL,
      applicationCategory: "FinanceApplication",
      operatingSystem: "Any",
      inLanguage: "ko-KR",
      description: HOME_DESCRIPTION,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "KRW",
      },
      featureList: [
        "24시간 세로형 일과·지출 결합 타임라인",
        "지출 시각 기준 일과 유형 자동 매칭",
        "가입 없는 30일 샘플 데이터 체험 모드",
        "1클릭 빠른 입력 프리셋 및 5초 Undo",
        "요일별 주간 기본 타임라인 템플릿",
        "월 총 목표 예산 및 8개 카테고리별 세부 예산 관리",
        "1~31일 일별 누적 막대·도넛·24시간 소비 집중도 차트",
        "Excel 호환 UTF-8 CSV 및 전체 JSON 데이터 내보내기",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: LANDING_FAQS.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      })),
    },
  ],
};

const serializedJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />
      <LandingPage />
    </>
  );
}
