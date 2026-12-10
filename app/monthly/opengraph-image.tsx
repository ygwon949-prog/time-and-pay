import { createOgImageResponse, OG_COLORS, OgShell } from "@/lib/og/shared";

export const alt = "월간 통계 | Time & Pay — 일별 추이와 활동별 소비 패턴 분석";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const DAILY_BARS = [
  { day: "02", segments: [{ h: 24, c: "#2563EB" }, { h: 18, c: "#D97706" }] },
  { day: "05", segments: [{ h: 36, c: "#7C3AED" }, { h: 28, c: "#E11D48" }] },
  { day: "08", segments: [{ h: 18, c: "#2563EB" }, { h: 20, c: "#059669" }] },
  { day: "11", segments: [{ h: 32, c: "#D97706" }, { h: 48, c: "#E11D48" }] },
  { day: "14", segments: [{ h: 40, c: "#2563EB" }, { h: 22, c: "#7C3AED" }] },
  { day: "17", segments: [{ h: 22, c: "#059669" }, { h: 16, c: "#D97706" }] },
  { day: "20", segments: [{ h: 34, c: "#E11D48" }, { h: 40, c: "#D97706" }] },
  { day: "23", segments: [{ h: 28, c: "#2563EB" }, { h: 24, c: "#7C3AED" }] },
  { day: "26", segments: [{ h: 20, c: "#0284C7" }, { h: 30, c: "#D97706" }] },
  { day: "29", segments: [{ h: 38, c: "#2563EB" }, { h: 30, c: "#F97316" }] },
] as const;

const DONUT_LEGEND = [
  { label: "외출·모임", pct: "34%", amount: "₩184,500", color: "#E11D48" },
  { label: "식사", pct: "28%", amount: "₩152,000", color: "#D97706" },
  { label: "학업 · 업무", pct: "24%", amount: "₩130,300", color: "#2563EB" },
  { label: "휴식 · 기타", pct: "14%", amount: "₩76,000", color: "#059669" },
] as const;

export default async function Image() {
  return createOgImageResponse(
    <OgShell
      routePath="/monthly"
      routeLabel="월간 통계"
      eyebrow="MONTHLY SPENDING ANALYTICS"
      eyebrowDotColor={OG_COLORS.pinDot}
      accentTone="coral"
      titleLines={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span>한 달의</span>
            <span style={{ color: OG_COLORS.accent, marginLeft: "11px" }}>소비 리듬</span>
            <span>,</span>
          </div>
          <div style={{ display: "flex" }}>
            <span>활동별 맥락으로 읽다</span>
          </div>
        </div>
      }
      description="1일~31일 활동별 누적 막대, 소비 비중 도넛, 24시간 집중도 차트로 내 소비 패턴을 입체적으로 진단합니다."
      chips={["활동별 누적 막대", "소비 비중 도넛", "24h 집중도 차트"]}
      rightVisual={
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Row 1: 2 KPI Mini Bento Cards */}
          <div style={{ display: "flex", gap: "14px" }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                backgroundColor: OG_COLORS.card,
                border: `1px solid ${OG_COLORS.border}`,
                borderRadius: "20px",
                padding: "16px 18px",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ fontSize: "13px", fontWeight: 500, color: OG_COLORS.textSecondary }}>
                  이번 달 총 지출
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: OG_COLORS.statusOkText,
                    backgroundColor: OG_COLORS.statusOkBg,
                    padding: "2px 9px",
                    borderRadius: "9999px",
                  }}
                >
                  -12%
                </span>
              </div>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 700,
                  color: OG_COLORS.textPrimary,
                  letterSpacing: "-0.02em",
                }}
              >
                ₩542,800
              </span>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                backgroundColor: OG_COLORS.card,
                border: `1px solid ${OG_COLORS.border}`,
                borderRadius: "20px",
                padding: "16px 18px",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span style={{ fontSize: "13px", fontWeight: 500, color: OG_COLORS.textSecondary }}>
                  일평균 지출액
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: OG_COLORS.accent,
                    backgroundColor: OG_COLORS.accentSoft,
                    padding: "2px 9px",
                    borderRadius: "9999px",
                  }}
                >
                  24일 기준
                </span>
              </div>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 700,
                  color: OG_COLORS.textPrimary,
                  letterSpacing: "-0.02em",
                }}
              >
                ₩22,600
              </span>
            </div>
          </div>

          {/* Row 2: Stacked Daily Bar Chart Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "20px",
              padding: "16px 20px",
              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: 700, color: OG_COLORS.textPrimary }}>
                일별 활동 유형 누적 추이
              </span>
              <span style={{ fontSize: "12px", fontWeight: 500, color: OG_COLORS.textMuted }}>
                점선: 일평균 기준
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                height: "102px",
                position: "relative",
                paddingTop: "8px",
              }}
            >
              {/* Dashed Average Line */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: "56px",
                  borderTop: `1.5px dashed ${OG_COLORS.borderDashed}`,
                  display: "flex",
                }}
              />

              {DAILY_BARS.map((bar) => (
                <div
                  key={bar.day}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "6px",
                    width: "34px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column-reverse",
                      width: "20px",
                      borderRadius: "6px 6px 2px 2px",
                      overflow: "hidden",
                    }}
                  >
                    {bar.segments.map((seg, i) => (
                      <div
                        key={i}
                        style={{
                          width: "100%",
                          height: `${seg.h}px`,
                          backgroundColor: seg.c,
                          display: "flex",
                        }}
                      />
                    ))}
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: 500, color: OG_COLORS.textMuted }}>
                    {bar.day}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Row 3: Donut + Activity Share Card */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "22px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "20px",
              padding: "16px 20px",
              boxShadow: "0 10px 24px rgba(15, 23, 42, 0.05)",
            }}
          >
            {/* Donut SVG */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "104px",
                height: "104px",
                position: "relative",
                flexShrink: 0,
              }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="104"
                height="104"
                viewBox="0 0 120 120"
              >
                <circle cx="60" cy="60" r="44" fill="none" stroke="#F1F5F9" strokeWidth="16" />
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#E11D48"
                  strokeWidth="16"
                  strokeDasharray="94 276.46"
                  strokeDashoffset="0"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#D97706"
                  strokeWidth="16"
                  strokeDasharray="77.4 276.46"
                  strokeDashoffset="-94"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="16"
                  strokeDasharray="66.3 276.46"
                  strokeDashoffset="-171.4"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="44"
                  fill="none"
                  stroke="#059669"
                  strokeWidth="16"
                  strokeDasharray="38.8 276.46"
                  strokeDashoffset="-237.7"
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: "11px", fontWeight: 500, color: OG_COLORS.textMuted }}>
                  활동 비중
                </span>
                <span style={{ fontSize: "15px", fontWeight: 700, color: OG_COLORS.textPrimary }}>
                  4종
                </span>
              </div>
            </div>

            {/* Legend */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
              {DONUT_LEGEND.map((item) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div
                      style={{
                        width: "10px",
                        height: "10px",
                        borderRadius: "9999px",
                        backgroundColor: item.color,
                        display: "flex",
                      }}
                    />
                    <span style={{ fontWeight: 700, color: OG_COLORS.textPrimary }}>
                      {item.label}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontWeight: 700, color: OG_COLORS.textPrimary }}>
                      {item.amount}
                    </span>
                    <span
                      style={{
                        width: "34px",
                        textAlign: "right",
                        fontWeight: 500,
                        color: OG_COLORS.textMuted,
                      }}
                    >
                      {item.pct}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    />,
  );
}
