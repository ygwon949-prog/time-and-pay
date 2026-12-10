import {
  createOgImageResponse,
  OG_COLORS,
  OgExpensePin,
  OgShell,
} from "@/lib/og/shared";

export const alt = "설정 | Time & Pay — 주간 기본 시간표, 빠른 프리셋, 데이터 백업";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const WEEK_DAYS = ["월", "화", "수", "목", "금", "토", "일"] as const;

const TEMPLATE_SLOTS = [
  {
    title: "오전 집중 학업",
    range: "09:00–12:00",
    bg: OG_COLORS.act.study.bg,
    fg: OG_COLORS.act.study.fg,
  },
  {
    title: "점심 식사",
    range: "12:00–13:00",
    bg: OG_COLORS.act.meal.bg,
    fg: OG_COLORS.act.meal.fg,
  },
  {
    title: "프로젝트 업무",
    range: "14:00–18:00",
    bg: OG_COLORS.act.work.bg,
    fg: OG_COLORS.act.work.fg,
  },
] as const;

export default async function Image() {
  return createOgImageResponse(
    <OgShell
      routePath="/settings"
      routeLabel="설정 & 템플릿"
      eyebrow="TEMPLATES, PRESETS & EXPORT"
      eyebrowDotColor="#7C3AED"
      accentTone="violet"
      titleLines={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span>나만의</span>
            <span style={{ color: OG_COLORS.accent, marginLeft: "11px" }}>주간 루틴</span>
            <span>과</span>
          </div>
          <div style={{ display: "flex" }}>
            <span>빠른 기록 환경 설정</span>
          </div>
        </div>
      }
      description="요일별 기본 시간표 템플릿, 최대 20개 빠른 입력 프리셋, 라이트·다크 테마와 CSV·JSON 백업을 관리합니다."
      chips={["주간 기본 시간표", "프리셋 20종", "CSV · JSON 백업"]}
      rightVisual={
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Top Card: Weekly Routine Template */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              backgroundColor: OG_COLORS.card,
              border: `1px solid ${OG_COLORS.border}`,
              borderRadius: "22px",
              padding: "18px 20px",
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
              <span style={{ fontSize: "15px", fontWeight: 700, color: OG_COLORS.textPrimary }}>
                주간 기본 타임라인 템플릿
              </span>
              <div
                style={{
                  display: "flex",
                  gap: "4px",
                  backgroundColor: OG_COLORS.subtle,
                  padding: "4px",
                  borderRadius: "10px",
                }}
              >
                {WEEK_DAYS.map((d) => {
                  const active = d === "목";
                  return (
                    <div
                      key={d}
                      style={{
                        width: "28px",
                        height: "24px",
                        borderRadius: "7px",
                        backgroundColor: active ? OG_COLORS.accent : "transparent",
                        color: active ? "#FFFFFF" : OG_COLORS.textSecondary,
                        fontSize: "12px",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {d}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {TEMPLATE_SLOTS.map((slot) => (
                <div
                  key={slot.title}
                  style={{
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
                      padding: "10px 14px",
                    }}
                  >
                    <span style={{ fontSize: "14px", fontWeight: 700, color: slot.fg }}>
                      {slot.title}
                    </span>
                    <span style={{ fontSize: "13px", fontWeight: 500, color: slot.fg }}>
                      {slot.range}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Row: 2 Mini Bento Cards (Quick Presets + Theme/Export) */}
          <div style={{ display: "flex", gap: "14px" }}>
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                backgroundColor: OG_COLORS.card,
                border: `1px solid ${OG_COLORS.border}`,
                borderRadius: "20px",
                padding: "16px 18px",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: 700, color: OG_COLORS.textPrimary }}>
                빠른 입력 프리셋
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <OgExpensePin label="아메리카노" amount="₩4,500" />
                <OgExpensePin label="대중교통" amount="₩1,500" />
              </div>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
                backgroundColor: OG_COLORS.card,
                border: `1px solid ${OG_COLORS.border}`,
                borderRadius: "20px",
                padding: "16px 18px",
                boxShadow: "0 10px 24px rgba(15, 23, 42, 0.04)",
              }}
            >
              <span style={{ fontSize: "14px", fontWeight: 700, color: OG_COLORS.textPrimary }}>
                테마 · 데이터 백업
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "8px 0",
                    borderRadius: "10px",
                    backgroundColor: OG_COLORS.accentSoft,
                    border: `1.5px solid ${OG_COLORS.accent}`,
                    color: OG_COLORS.accent,
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                >
                  라이트
                </div>
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "8px 0",
                    borderRadius: "10px",
                    backgroundColor: "#0F172A",
                    color: "#F8FAFC",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                >
                  다크
                </div>
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: OG_COLORS.textSecondary,
                    backgroundColor: OG_COLORS.subtle,
                    padding: "4px 10px",
                    borderRadius: "8px",
                  }}
                >
                  UTF-8 CSV
                </span>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 700,
                    color: OG_COLORS.textSecondary,
                    backgroundColor: OG_COLORS.subtle,
                    padding: "4px 10px",
                    borderRadius: "8px",
                  }}
                >
                  JSON 백업
                </span>
              </div>
            </div>
          </div>
        </div>
      }
    />,
  );
}
