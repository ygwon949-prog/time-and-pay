"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { useAppSession } from "@/components/providers/AppSessionProvider";

export default function HomePage() {
  const router = useRouter();
  const { user, authLoading } = useAppSession();

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  if (authLoading || user) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)]">
        <div className="h-16 border-b border-[var(--border-default)] bg-[var(--bg-card)]" />
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
          <div className="space-y-4 lg:col-span-5">
            <div className="h-6 w-48 animate-pulse rounded-full bg-[var(--bg-subtle)]" />
            <div className="h-24 w-full animate-pulse rounded-2xl bg-[var(--bg-subtle)]" />
            <div className="h-16 w-5/6 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
            <div className="flex gap-3 pt-2">
              <div className="h-12 w-48 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
              <div className="h-12 w-32 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />
            </div>
          </div>
          <div className="h-[480px] animate-pulse rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] lg:col-span-7" />
        </div>
      </div>
    );
  }

  return <LandingPage />;
}
