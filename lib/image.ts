const MAX_AVATAR_INPUT_BYTES = 10 * 1024 * 1024; // 10MB
const AVATAR_SIZE = 256;
const MAX_AVATAR_DATA_URL_LENGTH = 250_000;

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("이미지를 불러올 수 없습니다. 다른 파일을 선택해 주세요."));
    img.src = src;
  });
}

function supportsWebpEncode(canvas: HTMLCanvasElement): boolean {
  try {
    return canvas.toDataURL("image/webp", 0.8).startsWith("data:image/webp");
  } catch {
    return false;
  }
}

/**
 * 선택한 이미지 파일을 정사각형(256x256)으로 크롭·리사이즈하고
 * 사이트 내 프로필 전용 Data URL로 변환합니다. (원본 Google 계정 사진은 건드리지 않음)
 */
export async function processProfileImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("이미지 파일(JPG, PNG, WebP, GIF 등)만 선택할 수 있습니다.");
  }
  if (file.size > MAX_AVATAR_INPUT_BYTES) {
    throw new Error("이미지 파일 크기는 10MB 이하만 업로드할 수 있습니다.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(objectUrl);
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("브라우저에서 이미지 처리를 지원하지 않습니다.");
    }

    const useWebp = supportsWebpEncode(canvas);
    const mimeType = useWebp ? "image/webp" : "image/jpeg";

    if (!useWebp) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    }

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);

    for (const quality of [0.85, 0.72, 0.58]) {
      const dataUrl = canvas.toDataURL(mimeType, quality);
      if (dataUrl.length <= MAX_AVATAR_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    const fallback = canvas.toDataURL("image/jpeg", 0.5);
    if (fallback.length > MAX_AVATAR_DATA_URL_LENGTH) {
      throw new Error("이미지 용량이 너무 큽니다. 더 작은 이미지를 선택해 주세요.");
    }
    return fallback;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * 사용자가 입력한 외부 이미지 URL 형식을 검증합니다.
 */
export function validateProfileImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("이미지 URL을 입력해 주세요.");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error("올바른 URL 형식이 아닙니다. (예: https://example.com/photo.jpg)");
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("http:// 또는 https://로 시작하는 이미지 주소만 사용할 수 있습니다.");
  }
  if (trimmed.length > 2048) {
    throw new Error("이미지 URL이 너무 깁니다.");
  }
  return trimmed;
}
