import {
  createOgImageResponse,
  OG_COLORS,
  OgExpensePin,
  OgShell,
} from "@/lib/og/shared";
import { SITE_HOST } from "@/lib/seo";

export const alt = "Time & Pay — 24시간 일과 위에 소비 시점을 기록하세요";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const PREVIEW_ROWS = [
  {
    time: "09:00",
    label: "오전 집중 학업",
    range: "09:00–12:00",
    bg: OG_COLORS.act.study.bg,
    fg: OG_COLORS.act.study.fg,
    pin: { label: "아메리카노", amount: "₩4,500" },
  },
  {
    time: "12:00",
    label: "점심 식사",
    range: "12:00–13:15",
    bg: OG_COLORS.act.meal.bg,
    fg: OG_COLORS.act.meal.fg,
    pin: { label: "든든한 백반", amount: "₩9,500" },
  },
  {
    time: "14:00",
    label: "프로젝트 작업",
    range: "14:00–17:30",
    bg: OG_COLORS.act.work.bg,
    fg: OG_COLORS.act.work.fg,
    pin: { label: "오후 간식", amount: "₩3,500" },
  },
  {
    time: "20:00",
    label: "휴식 · 독서",
    range: "20:00–21:45",
    bg: OG_COLORS.act.rest.bg,
    fg: OG_COLORS.act.rest.fg,
    pin: null,
  },
] as const;

export default async function Image() {
  return createOgImageResponse(
    <OgShell
      routePath={SITE_HOST}
      routeLabel="일과·지출 결합 트래커"
      eyebrow="24시간 일과 × 지출 결합 소비 트래커"
      eyebrowDotColor={OG_COLORS.pinDot}
      accentTone="blue"
      titleLines={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{ color: OG_COLORS.accent }}>시간표</span>
            <span style={{ marginLeft: "11px" }}>위에</span>
          </div>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{ color: OG_COLORS.pinText }}>소비 핀</span>
            <span>을 꽂아보세요</span>
          </div>
        </div>
      }
      description="하루 일과 블록 위에 지출 시점을 직접 결합해, 언제 어떤 활동 중에 돈을 쓰는지 직관적으로 파악합니다."
      chips={["30일 무료 체험", "1클릭 프리셋", "24h 패턴 분석"]}
      rightVisual={
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: OG_COLORS.card,
            border: `1px solid ${OG_COLORS.border}`,
            borderRadius: "24px",
            overflow: "hidden",
            boxShadow: "0 18px 40px rgba(15, 23, 42, 0.06)",
          }}
        >
          {/* Card Window Top Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px 22px",
              borderBottom: `1px solid ${OG_COLORS.border}`,
              backgroundColor: "#F8FAFC",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "9999px",
                  backgroundColor: OG_COLORS.accent,
                  display: "flex",
                }}
              />
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: 700,
                  color: OG_COLORS.textPrimary,
                }}
              >
                24시간 일과 × 지출 타임라인
              </span>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "4px 12px",
                borderRadius: "9999px",
                backgroundColor: OG_COLORS.accentSoft,
                color: OG_COLORS.accent,
                fontSize: "13px",
                fontWeight: 700,
              }}
            >
              오늘 지출 ₩17,500
            </div>
          </div>

          {/* Timeline Rows */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              padding: "20px 22px",
            }}
          >
            {PREVIEW_ROWS.map((row) => (
              <div
                key={row.time}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <span
                  style={{
                    width: "46px",
                    fontSize: "13px",
                    fontWeight: 500,
                    color: OG_COLORS.textMuted,
                    textAlign: "right",
                    flexShrink: 0,
                  }}
                >
                  {row.time}
                </span>
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    backgroundColor: row.bg,
                    borderRadius: "14px",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: "5px",
                      alignSelf: "stretch",
                      backgroundColor: row.fg,
                      display: "flex",
                      flexShrink: 0,
                    }}
                  />
                  <div
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 14px",
                    }}
                  >
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span
                        style={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: row.fg,
                        }}
                      >
                        {row.label}
                      </span>
                      <span
                        style={{
                          fontSize: "12px",
                          fontWeight: 500,
                          color: row.fg,
                          opacity: 0.78,
                        }}
                      >
                        {row.range}
                      </span>
                    </div>
                    {row.pin ? (
                      <OgExpensePin label={row.pin.label} amount={row.pin.amount} />
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          padding: "5px 11px",
                          borderRadius: "9999px",
                          backgroundColor: "rgba(255, 255, 255, 0.78)",
                          color: row.fg,
                          fontSize: "13px",
                          fontWeight: 700,
                        }}
                      >
                        무지출 구간
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Auto-Match Strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "13px 22px",
              borderTop: `1px solid ${OG_COLORS.border}`,
              backgroundColor: OG_COLORS.accentSoft,
            }}
          >
            <span
              style={{
                fontSize: "14px",
                fontWeight: 700,
                color: OG_COLORS.accent,
              }}
            >
              지출 시각 기준 일과 자동 매칭 · 100% 연결
            </span>
            <span
              style={{
                fontSize: "13px",
                fontWeight: 700,
                color: OG_COLORS.statusOkText,
                backgroundColor: OG_COLORS.statusOkBg,
                padding: "4px 10px",
                borderRadius: "9999px",
              }}
            >
              페이스 여유 58%
            </span>
          </div>
        </div>
      }
    />,
  );
}
