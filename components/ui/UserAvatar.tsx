"use client";

import { useState } from "react";
import { User } from "lucide-react";
import { cn } from "@/lib/utils";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

interface UserAvatarProps {
  photoURL?: string | null;
  username?: string | null;
  size?: AvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, { container: string; text: string; icon: string }> = {
  xs: { container: "h-6 w-6", text: "text-[11px]", icon: "h-3.5 w-3.5" },
  sm: { container: "h-8 w-8", text: "text-xs", icon: "h-4 w-4" },
  md: { container: "h-10 w-10", text: "text-sm", icon: "h-5 w-5" },
  lg: { container: "h-14 w-14", text: "text-lg", icon: "h-6 w-6" },
  xl: { container: "h-20 w-20", text: "text-2xl", icon: "h-8 w-8" },
};

export function UserAvatar({
  photoURL,
  username,
  size = "sm",
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const styles = SIZE_CLASSES[size];
  const trimmedName = username?.trim() ?? "";
  const initial = trimmedName ? trimmedName.charAt(0).toUpperCase() : "";
  const showImage = Boolean(photoURL && failedSrc !== photoURL);

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border-default)] bg-[var(--bg-subtle)] font-semibold text-[var(--accent-primary)] select-none",
        styles.container,
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photoURL!}
          alt={trimmedName ? `${trimmedName} 프로필 사진` : "프로필 사진"}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(photoURL ?? null)}
          className="h-full w-full object-cover"
        />
      ) : initial ? (
        <span className={styles.text} aria-hidden="true">
          {initial}
        </span>
      ) : (
        <User className={styles.icon} aria-hidden="true" />
      )}
    </span>
  );
}
