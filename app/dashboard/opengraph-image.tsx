import {
  createOgImageResponse,
  OG_COLORS,
  OgExpensePin,
  OgShell,
} from "@/lib/og/shared";

export const alt = "일간 타임라인 | Time & Pay — 24시간 일과와 지출 핀을 한 화면에서";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const TIMELINE_SLOTS = [
  {
    hour: "08:00",
    title: "출근 · 이동",
    duration: "08:00–09:00",
    bg: OG_COLORS.act.commute.bg,
    fg: OG_COLORS.act.commute.fg,
    pin: { label: "지하철", amount: "₩1,500" },
  },
  {
    hour: "09:00",
    title: "오전 집중 학업",
    duration: "09:00–12:00",
    bg: OG_COLORS.act.study.bg,
    fg: OG_COLORS.act.study.fg,
    pin: { label: "아메리카노", amount: "₩4,500" },
  },
  {
    hour: "12:00",
    title: "점심 식사",
    duration: "12:00–13:15",
    bg: OG_COLORS.act.meal.bg,
    fg: OG_COLORS.act.meal.fg,
    pin: { label: "백반 정식", amount: "₩9,500" },
  },
  {
    hour: "14:00",
    title: "프로젝트 작업",
    duration: "13:30–17:30",
    bg: OG_COLORS.act.work.bg,
    fg: OG_COLORS.act.work.fg,
    pin: { label: "당충전 간식", amount: "₩3,500" },
  },
] as const;

export default async function Image() {
  return createOgImageResponse(
    <OgShell
      routePath="/dashboard"
      routeLabel="일간 타임라인"
      eyebrow="DAILY TIMELINE WORKSPACE"
      eyebrowDotColor={OG_COLORS.accent}
      accentTone="blue"
      titleLines={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span>오늘의</span>
            <span style={{ color: OG_COLORS.accent, marginLeft: "11px" }}>24시간</span>
            <span>,</span>
          </div>
          <div style={{ display: "flex" }}>
            <span>일과와 지출을 한눈에</span>
          </div>
        </div>
      }
      description="15분 스냅 타임라인과 1클릭 프리셋, 실시간 예산 페이스메이커로 하루 소비 맥락을 가볍게 기록합니다."
      chips={["15분 스냅 편집", "1클릭 + 5초 Undo", "일일 예산 페이스"]}
      rightVisual={
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Top Mini Card: Daily Budget Pacemaker */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "20px",
              padding: "16px 20px",
              boxShadow: "0 10px 26px rgba(15, 23, 42, 0.05)",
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
                    fontSize: "15px",
                    fontWeight: 700,
                    color: OG_COLORS.textPrimary,
                  }}
                >
                  오늘 지출 페이스
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: OG_COLORS.statusOkText,
                    backgroundColor: OG_COLORS.statusOkBg,
                    padding: "3px 10px",
                    borderRadius: "9999px",
                  }}
                >
                  여유 · 63%
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
                <span
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: OG_COLORS.textPrimary,
                  }}
                >
                  ₩19,000
                </span>
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 500,
                    color: OG_COLORS.textMuted,
                  }}
                >
                  / ₩30,000
                </span>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                width: "100%",
                height: "9px",
                borderRadius: "9999px",
                backgroundColor: OG_COLORS.subtle,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: "63%",
                  height: "100%",
                  borderRadius: "9999px",
                  backgroundColor: OG_COLORS.statusOk,
                  display: "flex",
                }}
              />
            </div>
          </div>

          {/* Main Card: 24h Vertical Timeline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "9px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "22px",
              padding: "16px 20px",
              boxShadow: "0 14px 34px rgba(15, 23, 42, 0.06)",
            }}
          >
            {TIMELINE_SLOTS.map((slot, idx) => (
              <div
                key={slot.hour}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <span
                    style={{
                      width: "44px",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: OG_COLORS.textMuted,
                      textAlign: "right",
                      flexShrink: 0,
                    }}
                  >
                    {slot.hour}
                  </span>
                  <div
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      backgroundColor: slot.bg,
                      borderRadius: "12px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "5px",
                        alignSelf: "stretch",
                        backgroundColor: slot.fg,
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
                        padding: "9px 13px",
                      }}
                    >
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span
                          style={{
                            fontSize: "14px",
                            fontWeight: 700,
                            color: slot.fg,
                          }}
                        >
                          {slot.title}
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 500,
                            color: slot.fg,
                            opacity: 0.78,
                          }}
                        >
                          {slot.duration}
                        </span>
                      </div>
                      <OgExpensePin label={slot.pin.label} amount={slot.pin.amount} />
                    </div>
                  </div>
                </div>

                {/* Current Time Indicator between 12:00 and 14:00 */}
                {idx === 2 ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: "48px",
                    }}
                  >
                    <div
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "9999px",
                        backgroundColor: OG_COLORS.statusDanger,
                        display: "flex",
                      }}
                    />
                    <div
                      style={{
                        flex: 1,
                        height: "2px",
                        backgroundColor: OG_COLORS.statusDanger,
                        display: "flex",
                      }}
                    />
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      }
    />,
  );
}
