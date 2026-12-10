import type { Metadata } from "next";
import { APP_CONFIG } from "@/constants/navigation";

export const DEFAULT_SITE_URL = "https://time-and-pay-zeta.vercel.app";

const rawAppUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : DEFAULT_SITE_URL);

export const SITE_URL = rawAppUrl.replace(/\/+$/, "");
export const SITE_HOST = new URL(SITE_URL).host;
export const SITE_NAME = APP_CONFIG.name;

export const DEFAULT_TITLE = `${APP_CONFIG.name} — 24시간 일과·지출 결합형 개인 소비 트래커`;
export const DEFAULT_DESCRIPTION =
  "하루 24시간 일과 타임라인 위에 지출 핀을 기록하고 활동별 소비 패턴과 월간 예산을 한눈에 관리하는 일과·지출 결합형 개인 소비 트래커 Time & Pay.";

export const BASE_KEYWORDS: string[] = [
  "Time & Pay",
  "일과 지출 트래커",
  "24시간 타임라인",
  "시간표 가계부",
  "개인 소비 트래커",
  "가계부 웹앱",
  "지출 관리",
  "월간 예산 관리",
  "소비 패턴 분석",
  "일과 관리",
];

export const DEFAULT_INDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-video-preview": -1,
    "max-image-preview": "large",
    "max-snippet": -1,
  },
};

export const WORKSPACE_NOINDEX_ROBOTS: NonNullable<Metadata["robots"]> = {
  index: false,
  follow: true,
  googleBot: {
    index: false,
    follow: true,
  },
};

export function getVerificationMetadata(): Metadata["verification"] | undefined {
  const google = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  const naver = process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION?.trim();

  if (!google && !naver) return undefined;

  return {
    ...(google ? { google } : {}),
    ...(naver
      ? {
          other: {
            "naver-site-verification": naver,
          },
        }
      : {}),
  };
}

interface PageMetadataOptions {
  /** Page title (uses root `title.template` unless `absoluteTitle` is true) */
  title: string;
  /** When true, sets `title.absolute` and ignores the root template */
  absoluteTitle?: boolean;
  /** Meta description for search snippets and social cards */
  description: string;
  /** Route pathname starting with `/` (used for canonical and og:url) */
  path: string;
  /** Page-specific keywords merged with core brand keywords */
  keywords?: string[];
  /** Whether search engines should index this route (default: true) */
  indexable?: boolean;
}

/**
 * Builds consistent page-level SEO metadata.
 * Intentionally omits `openGraph.images` and `twitter.images` so Next.js
 * automatically binds each route segment's colocated `opengraph-image.tsx`.
 */
export function createPageMetadata({
  title,
  absoluteTitle = false,
  description,
  path,
  keywords = [],
  indexable = true,
}: PageMetadataOptions): Metadata {
  const socialTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  const mergedKeywords = Array.from(new Set([...keywords, ...BASE_KEYWORDS]));

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    keywords: mergedKeywords,
    alternates: {
      canonical: path,
    },
    robots: indexable ? DEFAULT_INDEX_ROBOTS : WORKSPACE_NOINDEX_ROBOTS,
    openGraph: {
      type: "website",
      locale: "ko_KR",
      url: path,
      siteName: SITE_NAME,
      title: socialTitle,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
    },
  };
}
