"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Lock, Mail, Sparkles } from "lucide-react";
import { APP_CONFIG } from "@/constants/navigation";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

type AuthTab = "login" | "signup";

export default function LandingAuthPage() {
  const router = useRouter();
  const {
    user,
    authLoading,
    firebaseEnabled,
    enterDemoMode,
    signInWithEmail,
    signUpWithEmail,
    sendResetEmail,
    signInWithGoogle,
  } = useAppSession();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AuthTab>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const handleEnterDemo = () => {
    enterDemoMode();
    router.push("/dashboard");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("올바른 이메일 주소를 입력해 주세요.");
      return;
    }
    if (password.length < 8) {
      setErrorMsg("비밀번호는 8자 이상이어야 합니다.");
      return;
    }
    if (tab === "signup" && password !== confirmPassword) {
      setErrorMsg("비밀번호 확인이 일치하지 않습니다.");
      return;
    }

    setSubmitting(true);
    try {
      if (tab === "login") {
        await signInWithEmail(trimmedEmail, password);
      } else {
        await signUpWithEmail(trimmedEmail, password);
        showToast({ message: "회원가입이 완료되었습니다!", tone: "success" });
      }
      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "로그인에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.push("/dashboard");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Google 로그인에 실패했습니다.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    setErrorMsg(null);
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg("비밀번호를 재설정할 이메일 주소를 먼저 입력해 주세요.");
      return;
    }
    try {
      await sendResetEmail(trimmedEmail);
      showToast({
        message: "비밀번호 재설정 메일을 발송했습니다.",
        tone: "success",
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "메일 발송에 실패했습니다.");
    }
  };

  if (authLoading || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-4">
        <div className="h-[460px] w-full max-w-[440px] animate-pulse rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-10">
      <div className="w-full max-w-[440px] space-y-5">
        {/* Top Brand Header */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-white shadow-sm">
            <Clock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            {APP_CONFIG.name}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {APP_CONFIG.tagline}
          </p>
        </div>

        {/* Main Auth Bento Card (DESIGN.md 4.1) */}
        <Card className="space-y-5 p-6">
          {/* 1. Hero CTA: One-click Sample Experience */}
          <button
            type="button"
            onClick={handleEnterDemo}
            className="group flex w-full items-center justify-between rounded-2xl border border-blue-200 bg-blue-50/90 px-4 py-3.5 text-left transition-all hover:border-blue-300 hover:bg-blue-100/80 dark:border-blue-800/70 dark:bg-blue-950/50 dark:hover:bg-blue-950/80 cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-blue-950 dark:text-blue-100">
                  샘플 예시로 바로 체험하기
                </p>
                <p className="mt-0.5 text-xs text-blue-700 dark:text-blue-300">
                  가입 없이 30일 가상 일과·지출 데이터 즉시 체험
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent-primary)] transition-transform group-hover:translate-x-0.5" />
          </button>

          {/* 2. Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-[var(--border-default)]" />
            <span className="absolute bg-[var(--bg-card)] px-3 text-xs text-[var(--text-muted)]">
              또는 개인 계정으로 시작
            </span>
          </div>

          {/* 3. Google Sign-in */}
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] disabled:opacity-50 cursor-pointer"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
              />
            </svg>
            Google로 계속하기
          </button>

          {/* 4. Email / Password Tabbed Form */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 rounded-xl bg-[var(--bg-subtle)] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setErrorMsg(null);
                }}
                className={cn(
                  "rounded-lg py-1.5 transition-colors cursor-pointer",
                  tab === "login"
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-semibold"
                    : "text-[var(--text-secondary)]",
                )}
              >
                이메일 로그인
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("signup");
                  setErrorMsg(null);
                }}
                className={cn(
                  "rounded-lg py-1.5 transition-colors cursor-pointer",
                  tab === "signup"
                    ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs font-semibold"
                    : "text-[var(--text-secondary)]",
                )}
              >
                회원가입
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  이메일
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  비밀번호 (8자 이상)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="8자 이상 입력"
                    className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
                  />
                </div>
              </div>

              {tab === "signup" ? (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                    비밀번호 확인
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="비밀번호 다시 입력"
                      className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
                    />
                  </div>
                </div>
              ) : null}

              {errorMsg ? (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/50 dark:text-red-400">
                  {errorMsg}
                </p>
              ) : null}

              <Button type="submit" disabled={submitting} className="w-full" size="lg">
                {submitting
                  ? "처리 중..."
                  : tab === "login"
                    ? "로그인하기"
                    : "계정 만들기"}
              </Button>

              {tab === "login" ? (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:underline cursor-pointer"
                  >
                    비밀번호를 잊으셨나요?
                  </button>
                </div>
              ) : null}
            </form>

            {!firebaseEnabled ? (
              <p className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                Firebase 환경변수(<code className="font-mono">NEXT_PUBLIC_FIREBASE_*</code>)가 아직 설정되지 않았습니다. 위 <strong>샘플 예시로 바로 체험하기</strong>로 모든 핵심 기능을 즉시 테스트할 수 있습니다.
              </p>
            ) : null}
          </div>
        </Card>

        {/* Bottom Value Pills */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs text-[var(--text-secondary)]">
          <div className="bento-card px-2 py-2.5">
            <p className="font-semibold text-[var(--text-primary)]">24h 타임라인</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">일과·지출 결합</p>
          </div>
          <div className="bento-card px-2 py-2.5">
            <p className="font-semibold text-[var(--text-primary)]">1클릭 프리셋</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">즉시 등록 + Undo</p>
          </div>
          <div className="bento-card px-2 py-2.5">
            <p className="font-semibold text-[var(--text-primary)]">월간 인사이트</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">예산·활동 분석</p>
          </div>
        </div>
      </div>
    </div>
  );
}
