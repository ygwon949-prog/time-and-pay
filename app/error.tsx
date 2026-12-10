"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/Button";

export default function Error({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h2 className="text-xl font-semibold">문제가 발생했습니다</h2>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        페이지를 표시하는 중 예기치 않은 오류가 발생했습니다.
      </p>
      <Button onClick={() => retry()}>다시 시도</Button>
    </div>
  );
}
