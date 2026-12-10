"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  RotateCcw,
  Settings,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";
import { NAV_ITEMS, type NavItem } from "@/constants/navigation";
import { ProfileEditModal } from "@/components/profile/ProfileEditModal";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useTheme } from "@/components/providers/ThemeProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import {
  addDays,
  addMonths,
  formatDateDisplay,
  formatMonthDisplay,
  getMonthCalendarCells,
} from "@/lib/date";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: ReactNode;
  dateNav?: {
    mode: "day";
    value: string;
    onChange: (nextDate: string) => void;
    reflectionDates?: Set<string>;
  } | {
    mode: "month";
    value: string;
    onChange: (nextMonth: string) => void;
  };
}

function NavIcon({ name, className }: { name: NavItem["icon"]; className?: string }) {
  switch (name) {
    case "clock":
      return <Clock className={className} />;
    case "chart":
      return <BarChart3 className={className} />;
    case "wallet":
      return <Wallet className={className} />;
    case "settings":
      return <Settings className={className} />;
  }
}

export function AppShell({ children, dateNav }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, authLoading, today, resetDemoData, exitDemoMode, logout } = useAppSession();
  const { mode: themeMode, cycleTheme } = useTheme();
  const { showToast } = useToast();

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarViewMonth, setCalendarViewMonth] = useState<string>("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const calRef = useRef<HTMLDivElement>(null);
  const accRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (calRef.current && !calRef.current.contains(e.target as Node)) {
        setCalendarOpen(false);
      }
      if (accRef.current && !accRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, []);

  if (authLoading || !user || !today) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)]">
        <div className="h-16 border-b border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="mx-auto max-w-[1360px] px-4 py-6 lg:px-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="h-[580px] animate-pulse rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] lg:col-span-7" />
            <div className="space-y-5 lg:col-span-5">
              <div className="h-32 animate-pulse rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
              <div className="h-44 animate-pulse rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
              <div className="h-64 animate-pulse rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      await resetDemoData();
      showToast({ message: "30일 샘플 데이터가 초기 상태로 복구되었습니다.", tone: "success" });
    } finally {
      setResetting(false);
    }
  };

  const handleStartLoginFromDemo = () => {
    setAccountOpen(false);
    exitDemoMode();
    router.push("/");
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  const activeCalendarMonth =
    calendarViewMonth || (dateNav?.mode === "day" ? dateNav.value.slice(0, 7) : today.slice(0, 7));

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] pb-20 lg:pb-8">
      {/* DESIGN.md 4.2: 체험 모드 배너 (h-10) */}
      {user.isDemo ? (
        <div className="border-b border-indigo-200/80 bg-indigo-50 text-indigo-950 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-100">
          <div className="mx-auto flex min-h-10 max-w-[1360px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs lg:px-6">
            <div className="flex items-center gap-1.5 font-medium">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
              <span>
                샘플 체험 모드 중입니다. 변경사항은 이 브라우저에만 임시 저장됩니다.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={resetting}
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
              >
                <RotateCcw className="h-3 w-3" />
                샘플 초기화
              </button>
              <button
                type="button"
                onClick={handleStartLoginFromDemo}
                className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              >
                로그인하고 내 데이터 시작하기
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* DESIGN.md 4.2: 글로벌 헤더 (h-16, sticky top-0 z-30 backdrop-blur-md) */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-default)] bg-[var(--bg-card)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-4 lg:px-6">
          {/* Left: Brand Logo + Desktop Tabs */}
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2 text-base font-bold tracking-tight text-[var(--text-primary)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-sm font-bold text-white">
                T
              </span>
              <span className="hidden sm:inline">Time &amp; Pay</span>
            </Link>

            <nav aria-label="주 내비게이션" className="hidden items-center gap-1 lg:flex">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--bg-subtle)] text-[var(--accent-primary)] font-semibold"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]",
                    )}
                  >
                    <NavIcon name={item.icon} className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Center: Date / Month Navigation */}
          {dateNav ? (
            <div ref={calRef} className="relative flex items-center gap-1">
              <button
                type="button"
                aria-label={dateNav.mode === "day" ? "이전 날짜" : "이전 월"}
                onClick={() =>
                  dateNav.mode === "day"
                    ? dateNav.onChange(addDays(dateNav.value, -1))
                    : dateNav.onChange(addMonths(dateNav.value, -1))
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {dateNav.mode === "day" ? (
                <button
                  type="button"
                  onClick={() => {
                    setCalendarViewMonth(dateNav.value.slice(0, 7));
                    setCalendarOpen((o) => !o);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-semibold tabular-nums text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] sm:text-sm"
                >
                  <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>{formatDateDisplay(dateNav.value)}</span>
                </button>
              ) : (
                <div className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3 text-xs font-semibold tabular-nums text-[var(--text-primary)] sm:text-sm">
                  <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <span>{formatMonthDisplay(dateNav.value)}</span>
                </div>
              )}

              <button
                type="button"
                aria-label={dateNav.mode === "day" ? "다음 날짜" : "다음 월"}
                onClick={() =>
                  dateNav.mode === "day"
                    ? dateNav.onChange(addDays(dateNav.value, 1))
                    : dateNav.onChange(addMonths(dateNav.value, 1))
                }
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  dateNav.mode === "day"
                    ? dateNav.onChange(today)
                    : dateNav.onChange(today.slice(0, 7))
                }
                className="ml-0.5 hidden h-8 rounded-xl bg-[var(--bg-subtle)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)] sm:inline-flex sm:items-center"
              >
                {dateNav.mode === "day" ? "오늘" : "이번 달"}
              </button>

              {/* Mini Calendar Popover */}
              {calendarOpen && dateNav.mode === "day" ? (
                <div className="absolute left-1/2 top-11 z-40 w-72 -translate-x-1/2 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3.5 shadow-xl">
                  <div className="mb-2.5 flex items-center justify-between">
                    <button
                      type="button"
                      aria-label="이전 달"
                      onClick={() => setCalendarViewMonth(addMonths(activeCalendarMonth, -1))}
                      className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatMonthDisplay(activeCalendarMonth)}
                    </span>
                    <button
                      type="button"
                      aria-label="다음 달"
                      onClick={() => setCalendarViewMonth(addMonths(activeCalendarMonth, 1))}
                      className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-medium text-[var(--text-muted)]">
                    {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
                      <div key={d} className="py-1">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-0.5">
                    {getMonthCalendarCells(activeCalendarMonth).map((cell) => {
                      const isSelected = cell.date === dateNav.value;
                      const isTodayCell = cell.date === today;
                      const hasReflection = dateNav.reflectionDates?.has(cell.date);
                      return (
                        <button
                          key={cell.date}
                          type="button"
                          onClick={() => {
                            dateNav.onChange(cell.date);
                            setCalendarOpen(false);
                          }}
                          className={cn(
                            "relative flex h-8 flex-col items-center justify-center rounded-lg text-xs tabular-nums transition-colors",
                            isSelected
                              ? "bg-[var(--accent-primary)] font-semibold text-white"
                              : cell.inMonth
                                ? "text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                                : "text-[var(--text-muted)] opacity-50 hover:bg-[var(--bg-subtle)]",
                            isTodayCell && !isSelected && "ring-1 ring-[var(--accent-primary)]",
                          )}
                        >
                          <span>{Number(cell.date.slice(8, 10))}</span>
                          {hasReflection ? (
                            <span
                              className={cn(
                                "h-1 w-1 rounded-full",
                                isSelected ? "bg-white" : "bg-[var(--pin-dot)]",
                              )}
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div />
          )}

          {/* Right: Theme Toggle, Export Shortcut, Account Menu */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={cycleTheme}
              aria-label={`테마 전환 (현재: ${themeMode})`}
              title={`테마: ${themeMode === "light" ? "라이트" : themeMode === "dark" ? "다크" : "시스템"}`}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              {themeMode === "light" ? (
                <Sun className="h-4 w-4" />
              ) : themeMode === "dark" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Monitor className="h-4 w-4" />
              )}
            </button>

            <Link
              href="/settings#export"
              aria-label="데이터 내보내기"
              title="CSV / JSON 내보내기"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:flex"
            >
              <Download className="h-4 w-4" />
            </Link>

            <div ref={accRef} className="relative">
              <button
                type="button"
                onClick={() => setAccountOpen((o) => !o)}
                aria-label="계정 메뉴"
                className="flex h-9 items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <UserAvatar
                  photoURL={user.photoURL}
                  username={user.username}
                  size="xs"
                />
                <span className="hidden max-w-[100px] truncate md:inline">
                  {user.isDemo ? "체험 모드" : user.username}
                </span>
              </button>

              {accountOpen ? (
                <div className="absolute right-0 top-11 z-40 w-60 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-2 shadow-xl">
                  <div className="flex items-center gap-2.5 border-b border-[var(--border-default)] px-2.5 py-2">
                    <UserAvatar
                      photoURL={user.photoURL}
                      username={user.username}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {user.username}
                      </p>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {user.isDemo ? "로컬 브라우저 임시 세션" : user.email}
                      </p>
                    </div>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {!user.isDemo ? (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setProfileModalOpen(true);
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        프로필 수정
                      </button>
                    ) : null}
                    <Link
                      href="/settings"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      설정 &amp; 주간 시간표
                    </Link>
                    {user.isDemo ? (
                      <Button
                        size="sm"
                        className="mt-1 w-full"
                        onClick={handleStartLoginFromDemo}
                      >
                        돌아가기
                      </Button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        로그아웃
                      </button>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 lg:px-6">
        {children}
      </main>

      {/* DESIGN.md 4.5: 모바일 하단 고정 탭 바 (h-16, pb-safe) */}
      <nav
        aria-label="모바일 하단 내비게이션"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-default)] bg-[var(--bg-card)]/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid h-16 grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors",
                  active ? "text-[var(--accent-primary)] font-semibold" : "text-[var(--text-muted)]",
                )}
              >
                <NavIcon name={item.icon} className="h-5 w-5" />
                <span>{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <ProfileEditModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
    </div>
  );
}
