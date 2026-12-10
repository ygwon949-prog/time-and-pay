import { APP_CONFIG } from "@/constants/navigation";

export function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 text-xs text-zinc-500 sm:px-6 dark:text-zinc-400">
        <span>{APP_CONFIG.name}</span>
        <span>Built with Next.js &amp; TypeScript</span>
      </div>
    </footer>
  );
}
