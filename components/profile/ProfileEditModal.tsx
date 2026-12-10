"use client";

import { useRef, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import {
  Camera,
  Check,
  Info,
  Link2,
  Mail,
  RotateCcw,
  Trash2,
  Upload,
  User as UserIcon,
} from "lucide-react";
import { useAppSession } from "@/components/providers/AppSessionProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { processProfileImageFile, validateProfileImageUrl } from "@/lib/image";
import { cn } from "@/lib/utils";
import type { AppUser } from "@/types";

interface ProfileEditModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileEditModal({ open, onClose }: ProfileEditModalProps) {
  const { user } = useAppSession();

  return (
    <Modal
      open={open && Boolean(user && !user.isDemo)}
      onClose={onClose}
      title="프로필 수정"
      subtitle="이 사이트에서 표시되는 이름과 프로필 사진을 관리합니다."
      maxWidthClass="max-w-md"
      bottomSheetOnMobile
    >
      {open && user && !user.isDemo ? (
        <ProfileEditForm user={user} onClose={onClose} />
      ) : null}
    </Modal>
  );
}

function ProfileEditForm({ user, onClose }: { user: AppUser; onClose: () => void }) {
  const { updateUserProfile } = useAppSession();
  const { showToast } = useToast();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [username, setUsername] = useState(user.username);
  const [photoURL, setPhotoURL] = useState<string | null>(user.photoURL);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState(
    user.photoURL && !user.photoURL.startsWith("data:") ? user.photoURL : "",
  );
  const [processingImage, setProcessingImage] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setProcessingImage(true);
    try {
      const processedDataUrl = await processProfileImageFile(file);
      setPhotoURL(processedDataUrl);
      setShowUrlInput(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "이미지 처리 중 오류가 발생했습니다.",
      );
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFileSelected(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFileSelected(file);
    }
  };

  const handleApplyUrl = () => {
    setErrorMsg(null);
    try {
      const validUrl = validateProfileImageUrl(urlDraft);
      setPhotoURL(validUrl);
      setShowUrlInput(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "올바른 이미지 URL을 입력해 주세요.");
    }
  };

  const handleRestoreGooglePhoto = () => {
    if (!user.authPhotoURL) return;
    setErrorMsg(null);
    setPhotoURL(user.authPhotoURL);
    setUrlDraft(user.authPhotoURL);
    setShowUrlInput(false);
  };

  const handleRemovePhoto = () => {
    setErrorMsg(null);
    setPhotoURL(null);
    setUrlDraft("");
    setShowUrlInput(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = username.trim();
    if (!trimmedName) {
      setErrorMsg("사용자 이름을 입력해 주세요.");
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile({
        username: trimmedName,
        photoURL,
      });
      showToast({ message: "프로필이 저장되었습니다.", tone: "success" });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "프로필 저장 중 오류가 발생했습니다.",
      );
    } finally {
      setSaving(false);
    }
  };

  const canRestoreAuthPhoto =
    Boolean(user.authPhotoURL) && photoURL !== user.authPhotoURL;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Photo Upload / Preview Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleDrop}
        className={cn(
          "flex flex-col items-center rounded-2xl border border-dashed p-4 transition-colors",
          isDraggingFile
            ? "border-[var(--accent-primary)] bg-blue-50/60 dark:bg-blue-950/30"
            : "border-[var(--border-dashed)] bg-[var(--bg-subtle)]/60",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          aria-label="프로필 사진 파일 선택"
        />

        <button
          type="button"
          disabled={processingImage || saving}
          onClick={() => fileInputRef.current?.click()}
          aria-label="프로필 사진 변경 또는 추가"
          className="group relative rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:ring-offset-2 cursor-pointer"
        >
          <UserAvatar photoURL={photoURL} username={username} size="xl" />
          <span className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/45 text-white opacity-0 transition-opacity group-hover:opacity-100">
            <Camera className="h-5 w-5" />
          </span>
          <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-[var(--bg-card)] bg-[var(--accent-primary)] text-white shadow-xs">
            <Camera className="h-3.5 w-3.5" />
          </span>
        </button>

        <p className="mt-2.5 text-xs text-[var(--text-secondary)]">
          {processingImage
            ? "이미지를 최적화하는 중..."
            : "사진을 클릭하거나 이미지를 여기에 드래그하세요"}
        </p>

        {/* Photo Action Buttons */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          <Button
            type="button"
            variant="secondary"
            size="xs"
            disabled={processingImage || saving}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            {photoURL ? "사진 변경" : "사진 추가"}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="xs"
            disabled={processingImage || saving}
            onClick={() => {
              setErrorMsg(null);
              setShowUrlInput((v) => !v);
            }}
          >
            <Link2 className="h-3.5 w-3.5" />
            URL 입력
          </Button>

          {canRestoreAuthPhoto ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={processingImage || saving}
              onClick={handleRestoreGooglePhoto}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Google 기본 사진
            </Button>
          ) : null}

          {photoURL ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              disabled={processingImage || saving}
              onClick={handleRemovePhoto}
              className="text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              사진 제거
            </Button>
          ) : null}
        </div>

        {/* Optional Image URL Input */}
        {showUrlInput ? (
          <div className="mt-3 flex w-full items-center gap-1.5">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder="https://example.com/avatar.png"
              className="h-8 flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <Button
              type="button"
              size="xs"
              variant="primary"
              onClick={handleApplyUrl}
              className="h-8"
            >
              <Check className="h-3.5 w-3.5" />
              적용
            </Button>
          </div>
        ) : null}
      </div>

      {/* Site-only photo notice */}
      <div className="flex items-start gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
        <p>
          변경하거나 추가한 사진은 <strong>Time &amp; Pay 사이트 내부 프로필</strong>에만
          적용되며, 원본 Google 계정의 프로필 사진은 변경되지 않습니다.
        </p>
      </div>

      {/* Username Field */}
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label
            htmlFor="profile-username-input"
            className="text-xs font-medium text-[var(--text-secondary)]"
          >
            사용자 이름 (username)
          </label>
          <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {username.trim().length}/30
          </span>
        </div>
        <div className="relative">
          <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="profile-username-input"
            type="text"
            required
            maxLength={30}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="표시할 이름을 입력하세요"
            className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:bg-[var(--bg-card)] focus:outline-none"
          />
        </div>
      </div>

      {/* Email Read-only Field */}
      <div>
        <label
          htmlFor="profile-email-display"
          className="mb-1 block text-xs font-medium text-[var(--text-secondary)]"
        >
          이메일 (읽기 전용)
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            id="profile-email-display"
            type="text"
            readOnly
            disabled
            value={user.email ?? "-"}
            className="h-10 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-subtle)]/70 pl-9 pr-3 text-sm text-[var(--text-muted)] cursor-not-allowed"
          />
        </div>
      </div>

      {errorMsg ? (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/50 dark:text-red-400">
          {errorMsg}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-2 pt-1">
        <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving}>
          취소
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={saving || processingImage || username.trim().length === 0}
        >
          {saving ? "저장 중..." : "프로필 저장"}
        </Button>
      </div>
    </form>
  );
}
