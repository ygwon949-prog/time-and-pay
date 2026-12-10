"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  ChevronDown,
  Clock,
  Coffee,
  Download,
  HelpCircle,
  Home,
  Layers,
  Menu,
  Monitor,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
  Zap,
} from "lucide-react";
import { APP_CONFIG } from "@/constants/navigation";
import { FeatureBentoGrid } from "@/components/landing/FeatureBentoGrid";
import { InteractiveTimelinePreview } from "@/components/landing/InteractiveTimelinePreview";
import { LandingAuthCard } from "@/components/landing/LandingAuthCard";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { cn, formatCurrency } from "@/lib/utils";

type PersonaId = "student" | "worker" | "freelancer";

const SECTION_LINKS = [
  { href: "#why", label: "왜 Time & Pay?" },
  { href: "#features", label: "핵심 기능" },
  { href: "#how", label: "사용 흐름" },
  { href: "#faq", label: "FAQ" },
] as const;

const PERSONAS: Record<
  PersonaId,
  {
    label: string;
    role: string;
    icon: "study" | "work" | "home";
    headline: string;
    description: string;
    bullets: string[];
    sampleInsight: string;
    highlightStat: { label: string; value: string };
  }
> = {
  student: {
    label: "대학생 · 취준생",
    role: "시험 기간 카페·간식비 관리",
    icon: "study",
    headline: "공부할 때 새는 소액 간식비, 시간표로 딱 잡아요",
    description:
      "수업·과제 시간표 위에 커피와 편의점 지출을 1클릭으로 꽂아두면, 어느 요일·몇 시에 간식 소비가 몰리는지 바로 드러나요.",
    bullets: [
      "월~금 고정 수업 시간표를 주간 기본 템플릿으로 1초 불러오기",
      "아메리카노·학식·대중교통 1클릭 프리셋으로 3초 컷 기록",
      "카테고리별 세부 예산으로 카페·식비 초과 전 미리 경고",
    ],
    sampleInsight: "오후 3~5시 '학업' 시간대 카페·간식 지출이 월 카페비의 62%를 차지해요.",
    highlightStat: { label: "평균 기록 시간", value: "하루 45초" },
  },
  worker: {
    label: "직장인",
    role: "출퇴근·업무·회식 소비 분리",
    icon: "work",
    headline: "업무 스트레스로 쓴 지출과 계획된 소비를 구분해요",
    description:
      "출근 이동, 점심, 오후 커피, 저녁 모임까지 시간대별로 자동 분류되어 평일과 주말의 지출 온도 차이를 명쾌하게 보여줍니다.",
    bullets: [
      "일일 예산 페이스메이커로 월급 전까지 오늘 쓸 수 있는 한도 실시간 확인",
      "평일 vs 주말 지출 배수 및 기분('아쉬움') 연계 과소비 진단",
      "월말 정산용 Excel 호환 UTF-8 CSV & 전체 JSON 백업 지원",
    ],
    sampleInsight: "퇴근 후 '외출·모임' 19~21시 지출이 이번 달 총 지출의 44%예요.",
    highlightStat: { label: "일일 한도 가시화", value: "실시간 페이스" },
  },
  freelancer: {
    label: "프리랜서 · 자취생",
    role: "불규칙한 루틴 속 소비 리듬 파악",
    icon: "home",
    headline: "일정이 제각각이어도 24시간 집중도 차트가 리듬을 찾아줘요",
    description:
      "새벽 작업, 늦은 식사, 자정을 넘는 일정도 자동 분할되어 기록되고, 00시~24시 소비 집중도 그래프로 취약 시간대를 파악할 수 있어요.",
    bullets: [
      "자정(00:00)을 넘는 늦은 일정도 당일·익일 블록으로 자동 분할",
      "일과가 비어 있는 시간대 지출도 수동 활동 지정으로 맥락 유지",
      "야간 작업을 위한 FOUC 없는 깔끔한 다크 모드 기본 지원",
    ],
    sampleInsight: "22시 이후 '휴식' 시간대 배달 지출 비중이 전달보다 28% 줄었어요.",
    highlightStat: { label: "시간대 분석", value: "00시–24시" },
  },
};

const FAQS = [
  {
    q: "회원가입 없이 먼저 써볼 수 있나요?",
    a: "네! 상단의 '샘플 예시로 바로 체험하기' 버튼을 누르면 가입이나 로그인 없이 30일 치 가상 일과·지출·예산·회고 데이터가 채워진 대시보드로 바로 이동합니다. 추가·수정·드래그 편집까지 모두 직접 체험해 볼 수 있습니다.",
  },
  {
    q: "샘플 체험 모드 데이터와 내 개인 계정은 섞이지 않나요?",
    a: "완전히 분리됩니다. 샘플 체험 모드는 현재 브라우저의 localStorage에만 임시 저장되며, 언제든 '샘플 초기화'로 원본 복구할 수 있습니다. Google 또는 이메일로 로그인하면 본인 전용 Cloud Firestore 공간에서 안전하게 기록이 시작됩니다.",
  },
  {
    q: "일과를 등록하지 않은 빈 시간대에 지출하면 어떻게 되나요?",
    a: "해당 시각에 겹치는 일과 블록이 없으면 '일과 외'로 자동 분류됩니다. 원한다면 지출 등록 폼에서 원하는 활동 유형(예: 운동, 외출·모임)으로 수동 지정할 수 있으며, 수동 지정 값은 이후 일과가 변경되어도 그대로 보존됩니다.",
  },
  {
    q: "모바일에서도 타임라인 편집이 편한가요?",
    a: "네. 모바일에서는 하단 고정 탭 바, 상단 가로 스크롤 1클릭 프리셋 바, 바텀시트 등록 폼을 제공합니다. 타임라인에서는 일반 스와이프로 스크롤하고, 300ms 롱프레스로 일과 블록이나 지출 핀을 드래그해 이동할 수 있습니다.",
  },
  {
    q: "기록한 데이터를 엑셀이나 파일로 백업할 수 있나요?",
    a: "설정 페이지나 헤더의 내보내기 버튼에서 현재 월 또는 전체 기간의 지출·일과 내역을 Excel 한글 호환(UTF-8 BOM) CSV 파일로 내려받거나, 전체 설정이 포함된 구조화 JSON 백업 파일로 저장할 수 있습니다.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "하루 일과를 가볍게 깔아요",
    desc: "요일별 주간 기본 시간표를 원클릭으로 불러오거나, 빈 시간대를 클릭·드래그해 15분 단위로 일과를 배치합니다.",
    chip: "15분 스냅 · 겹침 방지",
  },
  {
    num: "02",
    title: "지출 핀을 1클릭으로 꽂아요",
    desc: "커피·교통·식사 같은 반복 지출은 프리셋 1번 탭으로 즉시 등록! 해당 시각의 일과 유형에 자동으로 연결되고 5초간 되돌릴 수 있어요.",
    chip: "자동 매칭 · 5초 Undo",
  },
  {
    num: "03",
    title: "페이스와 월간 패턴을 읽어요",
    desc: "일일 예산 페이스메이커로 오늘 한도를 점검하고, 월간 통계의 24시간 집중도 차트와 소비 진단으로 다음 달 계획을 다듬어요.",
    chip: "24h 집중도 · 패턴 진단",
  },
];

function PersonaIcon({ kind }: { kind: "study" | "work" | "home" }) {
  switch (kind) {
    case "study":
      return <BookOpen className="h-4 w-4" />;
    case "work":
      return <Briefcase className="h-4 w-4" />;
    case "home":
      return <Home className="h-4 w-4" />;
  }
}

export function LandingPage() {
  const router = useRouter();
  const { user, authLoading, enterDemoMode, logout } = useAppSession();
  const { mode: themeMode, cycleTheme } = useTheme();

  const isSignedInUser = !authLoading && Boolean(user && !user.isDemo);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authDefaultTab, setAuthDefaultTab] = useState<"login" | "signup">("login");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePersona, setActivePersona] = useState<PersonaId>("student");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const handleEnterDemo = () => {
    enterDemoMode();
    router.push("/dashboard");
  };

  const openAuth = (tab: "login" | "signup" = "login") => {
    setAuthDefaultTab(tab);
    setAuthModalOpen(true);
    setMobileMenuOpen(false);
  };

  const persona = PERSONAS[activePersona];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-default)] bg-[var(--bg-card)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand */}
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-bold tracking-tight text-[var(--text-primary)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-xs">
              <Clock className="h-4 w-4" />
            </span>
            <span>{APP_CONFIG.name}</span>
          </a>

          {/* Desktop Anchor Nav */}
          <nav aria-label="랜딩 내비게이션" className="hidden items-center gap-1 md:flex">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`테마 전환 (현재: ${themeMode})`}
              title={`테마: ${themeMode === "light" ? "라이트" : themeMode === "dark" ? "다크" : "시스템"}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {themeMode === "light" ? (
                <Sun className="h-4 w-4" />
              ) : themeMode === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </button>

            {isSignedInUser ? (
              <Button
                size="sm"
                onClick={() => router.push("/dashboard")}
                className="gap-1.5 whitespace-nowrap"
              >
                <span>내 타임라인</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Button>
            ) : (
              <>
                <div className="hidden sm:block">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openAuth("login")}
                    className="whitespace-nowrap"
                  >
                    로그인
                  </Button>
                </div>

                <Button size="sm" onClick={handleEnterDemo} className="gap-1.5 whitespace-nowrap">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">샘플 체험</span>
                  <span className="sm:hidden">체험</span>
                </Button>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "메뉴 닫기" : "메뉴 열기"}
              aria-expanded={mobileMenuOpen}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen ? (
          <div className="border-t border-[var(--border-default)] bg-[var(--bg-card)] px-4 py-3 md:hidden">
            <nav className="flex flex-col gap-1">
              {SECTION_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--border-default)] pt-3">
                {isSignedInUser ? (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        setMobileMenuOpen(false);
                        await logout();
                      }}
                    >
                      로그아웃
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        router.push("/dashboard");
                      }}
                    >
                      내 타임라인
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" size="sm" onClick={() => openAuth("login")}>
                      이메일 / Google 로그인
                    </Button>
                    <Button size="sm" onClick={handleEnterDemo}>
                      샘플 바로 체험
                    </Button>
                  </>
                )}
              </div>
            </nav>
          </div>
        ) : null}
      </header>

      <main id="top">
        {/* 1. HERO SECTION */}
        <section className="relative overflow-hidden border-b border-[var(--border-default)]/70">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:py-20">
            {/* Left Copy & CTAs (5 cols on lg) */}
            <div className="space-y-6 lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[var(--pin-dot)]" />
                <span>24시간 일과 × 지출 결합 소비 트래커</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl font-extrabold leading-[1.22] tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.65rem]">
                  돈이 어디서 새는지,
                  <br />
                  <span className="text-[var(--accent-primary)]">시간표</span> 위에{" "}
                  <span className="text-[var(--pin-text)]">핀</span>을 꽂아보세요
                </h1>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                  단순 영수증 목록으로는 소비 습관이 보이지 않아요.{" "}
                  <strong className="font-semibold text-[var(--text-primary)]">
                    Time &amp; Pay
                  </strong>
                  는 24시간 일과 블록 위에 지출 시점을 직접 결합해,{" "}
                  <span className="text-[var(--text-primary)] font-medium">
                    언제 · 어떤 활동 중에
                  </span>{" "}
                  돈을 쓰는지 직관적으로 보여줍니다.
                </p>
              </div>

              {/* Dual Hero CTA */}
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                {isSignedInUser ? (
                  <>
                    <button
                      type="button"
                      onClick={() => router.push("/dashboard")}
                      className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.99] cursor-pointer"
                    >
                      <Clock className="h-4 w-4" />
                      <span>내 타임라인으로 이동</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>

                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => void logout()}
                      className="h-12 px-5"
                    >
                      로그아웃
                    </Button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleEnterDemo}
                      className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.99] cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>샘플 예시로 바로 체험하기</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </button>

                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => openAuth("login")}
                      className="h-12 px-5"
                    >
                      로그인 · 무료 시작
                    </Button>
                  </>
                )}
              </div>

              {/* Frictionless Proof Points */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-2.5">
                  <p className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    30일
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    가입 없이 즉시 체험
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-2.5">
                  <p className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    1클릭
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    프리셋 + 5초 Undo
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-2.5">
                  <p className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                    24h
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    시간대별 소비 분석
                  </p>
                </div>
              </div>
            </div>

            {/* Right Interactive Timeline Playground (7 cols on lg) */}
            <div className="lg:col-span-7">
              <InteractiveTimelinePreview />
            </div>
          </div>
        </section>

        {/* 2. PROBLEM -> SOLUTION CONTRAST */}
        <section id="why" className="scroll-mt-20 py-14 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <Layers className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                기존 가계부와 무엇이 다른가요?
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                영수증 줄 세우기를 넘어,{" "}
                <span className="text-[var(--accent-primary)]">생활 맥락</span>을 연결합니다
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                같은 ₩4,500 커피라도 출근길 루틴인지, 오후 집중력 저하 간식인지에 따라 의미가 다릅니다.
              </p>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* Before: Traditional Receipt List */}
              <Card className="relative overflow-hidden p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                    기존 가계부
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">맥락 없는 단순 나열</span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
                  “어제 ₩31,500 썼네… 근데 왜 이렇게 많이 썼지?”
                </h3>

                <div className="mt-4 space-y-2">
                  {[
                    { name: "카페", amount: 4500, cat: "카페·간식" },
                    { name: "편의점", amount: 3500, cat: "카페·간식" },
                    { name: "점심 식사", amount: 9500, cat: "식비" },
                    { name: "배달 앱", amount: 14000, cat: "식비" },
                  ].map((row, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/50 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[var(--text-muted)]/50" />
                        <span className="font-medium text-[var(--text-primary)]">{row.name}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">{row.cat}</span>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {formatCurrency(row.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                <p className="mt-4 rounded-xl border border-dashed border-[var(--border-dashed)] px-3.5 py-2.5 text-xs text-[var(--text-muted)]">
                  금액과 카테고리만 남아 있어 <strong>언제, 어떤 일정 때문에</strong> 지출했는지
                  일주일만 지나도 기억나지 않아요.
                </p>
              </Card>

              {/* After: Time & Pay Contextual Timeline */}
              <Card className="relative overflow-hidden border-blue-200/90 p-5 sm:p-6 dark:border-blue-900/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[var(--accent-primary)] dark:bg-blue-950/70">
                    Time &amp; Pay
                  </span>
                  <span className="text-xs font-medium text-[var(--pin-text)]">
                    시간(Cool) × 소비(Warm) 결합
                  </span>
                </div>
                <h3 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
                  “오후 과제 중 간식 + 야근 후 배달이 원인였구나!”
                </h3>

                <div className="mt-4 space-y-2">
                  {[
                    {
                      time: "10:20",
                      actLabel: "오전 학업",
                      bg: "var(--act-study-bg)",
                      fg: "var(--act-study-fg)",
                      pin: "아메리카노",
                      amount: 4500,
                    },
                    {
                      time: "12:30",
                      actLabel: "점심 식사",
                      bg: "var(--act-meal-bg)",
                      fg: "var(--act-meal-fg)",
                      pin: "든든한 백반",
                      amount: 9500,
                    },
                    {
                      time: "15:10",
                      actLabel: "프로젝트 업무",
                      bg: "var(--act-work-bg)",
                      fg: "var(--act-work-fg)",
                      pin: "오후 간식",
                      amount: 3500,
                    },
                    {
                      time: "21:40",
                      actLabel: "퇴근 후 휴식",
                      bg: "var(--act-rest-bg)",
                      fg: "var(--act-rest-fg)",
                      pin: "보상 배달 야식",
                      amount: 14000,
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                      style={{
                        backgroundColor: item.bg,
                        borderLeft: `3px solid ${item.fg}`,
                      }}
                    >
                      <div className="flex items-center gap-2 font-semibold" style={{ color: item.fg }}>
                        <span className="tabular-nums opacity-80">{item.time}</span>
                        <span>{item.actLabel}</span>
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pin-border)] bg-[var(--pin-bg)] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[var(--pin-text)]">
                        <Coffee className="h-3 w-3" />
                        {item.pin} · {formatCurrency(item.amount)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl bg-blue-50/80 px-3.5 py-2.5 text-xs text-blue-950 dark:bg-blue-950/50 dark:text-blue-100">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
                  <span>
                    지출 시각을 기준으로 일과가 <strong>자동 매칭</strong>되어 활동별 소비 비중까지
                    바로 집계됩니다.
                  </span>
                </div>
              </Card>
            </div>
          </div>
        </section>

        {/* 3. INTERACTIVE BENTO FEATURE SHOWCASE */}
        <section
          id="features"
          className="scroll-mt-20 border-y border-[var(--border-default)]/70 bg-[var(--bg-subtle)]/35 py-14 sm:py-20"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <Zap className="h-3.5 w-3.5 text-[var(--pin-dot)]" />
                실제 앱의 핵심 기능 미리보기
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                기록은 가볍게, 분석은 입체적으로
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                카드 속 버튼과 필터를 눌러 Time &amp; Pay가 데이터를 보여주는 방식을 직접 확인해 보세요.
              </p>
            </div>

            <div className="mt-9">
              <FeatureBentoGrid />
            </div>
          </div>
        </section>

        {/* 4. 3-STEP QUICK FLOW */}
        <section id="how" className="scroll-mt-20 py-14 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                하루 1분 기록 루틴
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                귀찮아서 포기하지 않도록, 딱 3단계로 줄였어요
              </h2>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-5">
              {STEPS.map((step) => (
                <Card key={step.num} className="flex flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-primary)]/10 text-sm font-extrabold tabular-nums text-[var(--accent-primary)]">
                        {step.num}
                      </span>
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                        {step.chip}
                      </span>
                    </div>
                    <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                      {step.desc}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PERSONA / USE-CASE TABS */}
        <section className="border-y border-[var(--border-default)]/70 bg-[var(--bg-subtle)]/35 py-14 sm:py-20">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                  라이프스타일별 활용법
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  이런 분들에게 딱 맞아요
                </h2>
              </div>

              {/* Persona Switcher */}
              <div className="inline-flex w-full flex-wrap rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-1 sm:w-auto">
                {(Object.keys(PERSONAS) as PersonaId[]).map((id) => {
                  const item = PERSONAS[id];
                  const active = activePersona === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActivePersona(id)}
                      className={cn(
                        "inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:flex-initial cursor-pointer",
                        active
                          ? "bg-[var(--accent-primary)] text-white"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                      )}
                    >
                      <PersonaIcon kind={item.icon} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <Card className="mt-6 grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-12 lg:items-center">
              <div className="space-y-4 lg:col-span-7">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                  {persona.role}
                </span>
                <h3 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                  {persona.headline}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {persona.description}
                </p>
                <ul className="space-y-2 pt-1">
                  {persona.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[var(--text-primary)] sm:text-sm">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                        <Check className="h-3 w-3" />
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/70 p-4 sm:p-5 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    실제 진단 메시지 예시
                  </span>
                  <span className="rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]">
                    {persona.highlightStat.label}: {persona.highlightStat.value}
                  </span>
                </div>
                <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--pin-bg)] text-[var(--pin-text)]">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                      “{persona.sampleInsight}”
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="w-full justify-between"
                  onClick={handleEnterDemo}
                >
                  <span>30일 샘플 데이터로 바로 확인해 보기</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          </div>
        </section>

        {/* 6. FAQ ACCORDION */}
        <section id="faq" className="scroll-mt-20 py-14 sm:py-20">
          <div className="mx-auto max-w-[820px] px-4 sm:px-6">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <HelpCircle className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                자주 묻는 질문
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                시작 전에 궁금한 점을 모았어요
              </h2>
            </div>

            <div className="mt-8 space-y-2.5">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]/50 cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200",
                          isOpen && "rotate-180 text-[var(--accent-primary)]",
                        )}
                      />
                    </button>
                    {isOpen ? (
                      <div className="border-t border-[var(--border-default)]/70 px-5 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                        {item.a}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. FINAL CTA + INLINE AUTH SECTION */}
        <section
          id="start"
          className="scroll-mt-20 border-t border-[var(--border-default)] bg-[var(--bg-subtle)]/40 py-14 sm:py-20"
        >
          <div className="mx-auto grid max-w-[1120px] grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10">
            {/* Left Final Pitch (7 cols) */}
            <div className="space-y-5 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>무료 시작 · 개인별 데이터 격리</span>
              </div>

              <h2 className="text-2xl font-extrabold leading-snug tracking-tight text-[var(--text-primary)] sm:text-3xl lg:text-4xl">
                오늘 하루,
                <br />
                시간표 위에 첫 소비 핀을 꽂아보세요
              </h2>

              <p className="max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                일단 30일 가상 데이터로 가볍게 둘러보거나, Google·이메일 계정으로 바로 나만의
                타임라인과 주간 기본 시간표를 시작할 수 있습니다.
              </p>

              <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                {[
                  { icon: Sparkles, text: "가입 없는 30일 샘플 체험 모드" },
                  { icon: Clock, text: "24h 드래그 타임라인 & 1클릭 프리셋" },
                  { icon: Download, text: "Excel 호환 CSV · 전체 JSON 내보내기" },
                  { icon: Moon, text: "라이트 · 다크 · 시스템 테마 완벽 대응" },
                ].map((feat, idx) => {
                  const Icon = feat.icon;
                  return (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      <span>{feat.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Inline Auth Bento Card (5 cols) */}
            <Card className="p-5 sm:p-6 lg:col-span-5">
              {isSignedInUser && user ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {user.username}님으로 로그인됨
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {user.email ?? "개인 계정 세션이 유지되고 있습니다."}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button
                      size="lg"
                      className="w-full gap-1.5"
                      onClick={() => router.push("/dashboard")}
                    >
                      <span>내 타임라인으로 이동</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => void logout()}
                    >
                      로그아웃
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-4">
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      바로 시작하기
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      샘플로 체험하거나 개인 계정으로 로그인하세요.
                    </p>
                  </div>
                  <LandingAuthCard />
                </>
              )}
            </Card>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-default)] bg-[var(--bg-card)]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 py-8 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white">
              <Clock className="h-3.5 w-3.5" />
            </span>
            <div>
              <p className="font-bold text-[var(--text-primary)]">{APP_CONFIG.name}</p>
              <p className="text-[11px]">{APP_CONFIG.tagline}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-[var(--text-primary)]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={isSignedInUser ? () => router.push("/dashboard") : handleEnterDemo}
              className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {isSignedInUser ? "내 타임라인" : "샘플 체험하기"}
            </button>
          </div>
        </div>
      </footer>

      {/* Auth Modal (Header / Hero login button) */}
      <Modal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        title="Time & Pay 시작하기"
        subtitle="Google 또는 이메일 계정으로 나만의 일과·소비 타임라인을 관리하세요."
        maxWidthClass="max-w-[440px]"
        bottomSheetOnMobile
      >
        <LandingAuthCard
          defaultTab={authDefaultTab}
          onAuthSuccess={() => setAuthModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
