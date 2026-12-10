import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ReactElement, ReactNode } from "react";
import { ImageResponse } from "next/og";
import { SITE_HOST } from "@/lib/seo";

export const OG_SIZE = {
  width: 1200,
  height: 630,
} as const;

export const OG_CONTENT_TYPE = "image/png";

/**
 * Exact light-mode palette from app/globals.css & docs/DESIGN.md
 * (Clean Fintech + Bento Grid: Cool Time x Warm Spending)
 */
export const OG_COLORS = {
  canvas: "#F8FAFC",
  card: "#FFFFFF",
  subtle: "#F1F5F9",
  border: "#E2E8F0",
  borderDashed: "#CBD5E1",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  accent: "#2563EB",
  accentSoft: "#EFF6FF",
  accentBorder: "#BFDBFE",

  // Expense Pin (Warm Coral Orange)
  pinBg: "#FFF7ED",
  pinBorder: "#FDBA74",
  pinText: "#EA580C",
  pinDot: "#F97316",

  // Budget & Today Indicator
  statusOk: "#10B981",
  statusOkBg: "#ECFDF5",
  statusOkText: "#047857",
  statusWarn: "#F59E0B",
  statusWarnBg: "#FFFBEB",
  statusWarnText: "#B45309",
  statusDanger: "#EF4444",
  statusDangerBg: "#FEF2F2",
  statusDangerText: "#DC2626",

  // ActivityType Matrix (Light)
  act: {
    sleep: { bg: "#EEF2FF", fg: "#4F46E5" },
    study: { bg: "#EFF6FF", fg: "#2563EB" },
    work: { bg: "#F5F3FF", fg: "#7C3AED" },
    meal: { bg: "#FFFBEB", fg: "#D97706" },
    rest: { bg: "#ECFDF5", fg: "#059669" },
    outing: { bg: "#FFF1F2", fg: "#E11D48" },
    exercise: { bg: "#F7FEE7", fg: "#65A30D" },
    commute: { bg: "#F0F9FF", fg: "#0284C7" },
    unassigned: { bg: "#F1F5F9", fg: "#475569" },
  },
} as const;

type OgFontConfig = {
  name: string;
  data: Buffer;
  style: "normal";
  weight: 500 | 700;
};

const [pretendardMedium, pretendardBold] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Pretendard-Medium.otf")),
  readFile(join(process.cwd(), "assets/fonts/Pretendard-Bold.otf")),
]);

const OG_FONTS: OgFontConfig[] = [
  {
    name: "Pretendard",
    data: pretendardMedium,
    style: "normal",
    weight: 500,
  },
  {
    name: "Pretendard",
    data: pretendardBold,
    style: "normal",
    weight: 700,
  },
];

export function createOgImageResponse(element: ReactElement) {
  return new ImageResponse(element, {
    ...OG_SIZE,
    fonts: OG_FONTS,
  });
}

export function BrandClockIcon({ size = 22 }: { size?: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="#FFFFFF"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export function OgExpensePin({
  label,
  amount,
}: {
  label: string;
  amount: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "7px",
        padding: "5px 12px",
        borderRadius: "9999px",
        backgroundColor: OG_COLORS.pinBg,
        border: `1.5px solid ${OG_COLORS.pinBorder}`,
        color: OG_COLORS.pinText,
        fontSize: "14px",
        fontWeight: 700,
        boxShadow: "0 2px 6px rgba(249, 115, 22, 0.12)",
      }}
    >
      <div
        style={{
          width: "7px",
          height: "7px",
          borderRadius: "9999px",
          backgroundColor: OG_COLORS.pinDot,
          display: "flex",
        }}
      />
      <span>{label}</span>
      <span>·</span>
      <span>{amount}</span>
    </div>
  );
}

interface OgShellProps {
  routePath: string;
  routeLabel: string;
  eyebrow: string;
  eyebrowDotColor?: string;
  titleLines: ReactNode;
  description: string;
  chips: string[];
  accentTone?: "blue" | "coral" | "emerald" | "violet";
  rightVisual: ReactNode;
}

const ACCENT_GLOWS = {
  blue: {
    topLeft: "rgba(37, 99, 235, 0.14)",
    bottomRight: "rgba(249, 115, 22, 0.13)",
  },
  coral: {
    topLeft: "rgba(249, 115, 22, 0.14)",
    bottomRight: "rgba(37, 99, 235, 0.13)",
  },
  emerald: {
    topLeft: "rgba(16, 185, 129, 0.14)",
    bottomRight: "rgba(37, 99, 235, 0.12)",
  },
  violet: {
    topLeft: "rgba(124, 58, 237, 0.13)",
    bottomRight: "rgba(37, 99, 235, 0.12)",
  },
} as const;

export function OgShell({
  routePath,
  routeLabel,
  eyebrow,
  eyebrowDotColor = OG_COLORS.pinDot,
  titleLines,
  description,
  chips,
  accentTone = "blue",
  rightVisual,
}: OgShellProps) {
  const glow = ACCENT_GLOWS[accentTone];

  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: OG_COLORS.canvas,
        fontFamily: "Pretendard, sans-serif",
        padding: "42px 52px 38px 52px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Subtle Dual-Tone Ambient Glows (Cool Blue x Warm Coral) */}
      <div
        style={{
          position: "absolute",
          top: "-140px",
          left: "-120px",
          width: "520px",
          height: "520px",
          borderRadius: "9999px",
          backgroundImage: `radial-gradient(circle, ${glow.topLeft} 0%, rgba(248, 250, 252, 0) 70%)`,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: "-160px",
          right: "-100px",
          width: "560px",
          height: "560px",
          borderRadius: "9999px",
          backgroundImage: `radial-gradient(circle, ${glow.bottomRight} 0%, rgba(248, 250, 252, 0) 70%)`,
          display: "flex",
        }}
      />

      {/* Top Brand Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "13px",
              backgroundColor: OG_COLORS.accent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 6px 18px rgba(37, 99, 235, 0.25)",
            }}
          >
            <BrandClockIcon size={22} />
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "23px",
                fontWeight: 700,
                color: OG_COLORS.textPrimary,
                letterSpacing: "-0.03em",
                lineHeight: 1.1,
              }}
            >
              Time &amp; Pay
            </span>
          </div>
        </div>

        {/* Route Path Pill */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            backgroundColor: OG_COLORS.card,
            border: `1px solid ${OG_COLORS.border}`,
            borderRadius: "9999px",
            padding: "8px 16px",
          }}
        >
          <span
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: OG_COLORS.accent,
              letterSpacing: "-0.01em",
            }}
          >
            {routePath}
          </span>
          <div
            style={{
              width: "4px",
              height: "4px",
              borderRadius: "9999px",
              backgroundColor: OG_COLORS.borderDashed,
              display: "flex",
            }}
          />
          <span
            style={{
              fontSize: "14px",
              fontWeight: 500,
              color: OG_COLORS.textSecondary,
            }}
          >
            {routeLabel}
          </span>
        </div>
      </div>

      {/* Main Split Bento Content */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "44px",
          flex: 1,
          marginTop: "24px",
          marginBottom: "20px",
          position: "relative",
        }}
      >
        {/* Left Copy Column */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            width: "475px",
            flexShrink: 0,
          }}
        >
          {/* Eyebrow Pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              alignSelf: "flex-start",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "9999px",
              padding: "7px 14px",
              marginBottom: "22px",
            }}
          >
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "9999px",
                backgroundColor: eyebrowDotColor,
                display: "flex",
              }}
            />
            <span
              style={{
                fontSize: "15px",
                fontWeight: 700,
                color: OG_COLORS.textSecondary,
              }}
            >
              {eyebrow}
            </span>
          </div>

          {/* Headline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "48px",
              fontWeight: 700,
              lineHeight: 1.2,
              letterSpacing: "-0.035em",
              color: OG_COLORS.textPrimary,
              marginBottom: "18px",
            }}
          >
            {titleLines}
          </div>

          {/* Subtitle */}
          <div
            style={{
              display: "flex",
              fontSize: "19px",
              fontWeight: 500,
              lineHeight: 1.58,
              color: OG_COLORS.textSecondary,
              marginBottom: "28px",
              wordBreak: "keep-all",
            }}
          >
            {description}
          </div>

          {/* Feature Chips */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            {chips.map((chip) => (
              <div
                key={chip}
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: OG_COLORS.card,
                  border: `1px solid ${OG_COLORS.border}`,
                  borderRadius: "12px",
                  padding: "8px 14px",
                  fontSize: "15px",
                  fontWeight: 700,
                  color: OG_COLORS.textPrimary,
                }}
              >
                {chip}
              </div>
            ))}
          </div>
        </div>

        {/* Right Custom Bento Showcase */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            height: "418px",
            justifyContent: "center",
          }}
        >
          {rightVisual}
        </div>
      </div>

      {/* Subtle Bottom Strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderTop: `1px solid ${OG_COLORS.border}`,
          paddingTop: "14px",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span
            style={{
              fontSize: "14px",
              fontWeight: 700,
              color: OG_COLORS.textSecondary,
            }}
          >
            {SITE_HOST}
          </span>
          <span
            style={{
              fontSize: "14px",
              fontWeight: 500,
              color: OG_COLORS.borderDashed,
            }}
          >
            ·
          </span>
          <span
            style={{
              fontSize: "14px",
              fontWeight: 500,
              color: OG_COLORS.textMuted,
            }}
          >
            24시간 일과 위에 소비 시점을 기록하세요
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "9999px",
                backgroundColor: OG_COLORS.accent,
                display: "flex",
              }}
            />
            <span style={{ fontSize: "13px", fontWeight: 700, color: OG_COLORS.textSecondary }}>
              일과 타임라인
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <div
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "9999px",
                backgroundColor: OG_COLORS.pinDot,
                display: "flex",
              }}
            />
            <span style={{ fontSize: "13px", fontWeight: 700, color: OG_COLORS.textSecondary }}>
              지출 핀 자동 매칭
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
