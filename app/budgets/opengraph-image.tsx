import { createOgImageResponse, OG_COLORS, OgShell } from "@/lib/og/shared";

export const alt = "예산 관리 | Time & Pay — 월 목표 예산과 카테고리별 소진율 추적";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const CATEGORY_BUDGET_ROWS = [
  {
    label: "식비",
    spent: "₩215,000",
    limit: "₩300,000",
    pct: 72,
    statusLabel: "정상",
    barColor: OG_COLORS.statusOk,
    pillBg: OG_COLORS.statusOkBg,
    pillFg: OG_COLORS.statusOkText,
  },
  {
    label: "카페·간식",
    spent: "₩92,000",
    limit: "₩100,000",
    pct: 92,
    statusLabel: "주의",
    barColor: OG_COLORS.statusWarn,
    pillBg: OG_COLORS.statusWarnBg,
    pillFg: OG_COLORS.statusWarnText,
  },
  {
    label: "교통비",
    spent: "₩48,000",
    limit: "₩80,000",
    pct: 60,
    statusLabel: "정상",
    barColor: OG_COLORS.statusOk,
    pillBg: OG_COLORS.statusOkBg,
    pillFg: OG_COLORS.statusOkText,
  },
  {
    label: "쇼핑",
    spent: "₩112,000",
    limit: "₩100,000",
    pct: 100,
    displayPct: "112%",
    statusLabel: "초과",
    barColor: OG_COLORS.statusDanger,
    pillBg: OG_COLORS.statusDangerBg,
    pillFg: OG_COLORS.statusDangerText,
  },
] as const;

export default async function Image() {
  return createOgImageResponse(
    <OgShell
      routePath="/budgets"
      routeLabel="예산 관리"
      eyebrow="MONTHLY BUDGET TRACKER"
      eyebrowDotColor={OG_COLORS.statusOk}
      accentTone="emerald"
      titleLines={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{ color: OG_COLORS.statusOkText }}>목표 예산</span>
            <span style={{ marginLeft: "11px" }}>안에서,</span>
          </div>
          <div style={{ display: "flex" }}>
            <span>흔들리지 않는 소비 페이스</span>
          </div>
        </div>
      }
      description="월 총 예산과 8개 카테고리별 세부 한도를 설정하고 정상·주의·초과 상태를 실시간으로 추적합니다."
      chips={["직전 월 자동 이월", "8종 세부 한도", "실시간 소진율"]}
      rightVisual={
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Top Card: Total Monthly Budget */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "22px",
              padding: "20px 22px",
              boxShadow: "0 12px 30px rgba(15, 23, 42, 0.05)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: 700, color: OG_COLORS.textSecondary }}>
                월 총 목표 예산
              </span>
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: 700,
                  color: OG_COLORS.statusOkText,
                  backgroundColor: OG_COLORS.statusOkBg,
                  padding: "4px 12px",
                  borderRadius: "9999px",
                }}
              >
                정상 · 68% 소진
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  fontSize: "34px",
                  fontWeight: 700,
                  color: OG_COLORS.textPrimary,
                  letterSpacing: "-0.03em",
                }}
              >
                ₩800,000
              </span>
              <span style={{ fontSize: "15px", fontWeight: 700, color: OG_COLORS.accent }}>
                잔여 ₩257,200
              </span>
            </div>

            <div
              style={{
                display: "flex",
                width: "100%",
                height: "10px",
                borderRadius: "9999px",
                backgroundColor: OG_COLORS.subtle,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: "68%",
                  height: "100%",
                  borderRadius: "9999px",
                  backgroundColor: OG_COLORS.statusOk,
                  display: "flex",
                }}
              />
            </div>
          </div>

          {/* Bottom Card: Category Budget Progress */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "22px",
              padding: "18px 22px",
              boxShadow: "0 14px 34px rgba(15, 23, 42, 0.06)",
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
                카테고리별 세부 예산 현황
              </span>
              <span style={{ fontSize: "12px", fontWeight: 500, color: OG_COLORS.textMuted }}>
                정상 · 주의(80%+) · 초과(100%+)
              </span>
            </div>

            {CATEGORY_BUDGET_ROWS.map((row) => (
              <div
                key={row.label}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        fontSize: "14px",
                        fontWeight: 700,
                        color: OG_COLORS.textPrimary,
                      }}
                    >
                      {row.label}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: row.pillFg,
                        backgroundColor: row.pillBg,
                        padding: "2px 8px",
                        borderRadius: "9999px",
                      }}
                    >
                      {row.statusLabel}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "13px", fontWeight: 700, color: OG_COLORS.textPrimary }}>
                      {row.spent}
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: 500, color: OG_COLORS.textMuted }}>
                      / {row.limit}
                    </span>
                    <span
                      style={{
                        width: "40px",
                        textAlign: "right",
                        fontSize: "13px",
                        fontWeight: 700,
                        color: row.pillFg,
                      }}
                    >
                      {"displayPct" in row ? row.displayPct : `${row.pct}%`}
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    width: "100%",
                    height: "7px",
                    borderRadius: "9999px",
                    backgroundColor: OG_COLORS.subtle,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${row.pct}%`,
                      height: "100%",
                      borderRadius: "9999px",
                      backgroundColor: row.barColor,
                      display: "flex",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      }
    />,
  );
}
