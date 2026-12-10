import { Card } from "@/components/ui/Card";
import { APP_CONFIG } from "@/constants/navigation";

const STRUCTURE_ITEMS = [
  {
    title: "app/",
    description: "App Router 페이지, 레이아웃, 로딩/에러/404 화면 및 API 라우트",
  },
  {
    title: "components/",
    description: "공통 레이아웃(layout/)과 재사용 UI 컴포넌트(ui/)",
  },
  {
    title: "lib/ · hooks/",
    description: "포맷터·유틸리티 함수 및 클라이언트 커스텀 훅",
  },
  {
    title: "types/ · constants/",
    description: "도메인 TypeScript 타입 정의 및 전역 상수 설정",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-8 px-4 py-16 sm:px-6">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {APP_CONFIG.name}
        </h1>
        <p className="max-w-2xl text-base text-zinc-600 dark:text-zinc-400">
          {APP_CONFIG.description}. 기본 프로젝트 구조가 준비되었습니다.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {STRUCTURE_ITEMS.map((item) => (
          <Card key={item.title} className="space-y-2">
            <h2 className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {item.title}
            </h2>
            <p className="text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {item.description}
            </p>
          </Card>
        ))}
      </section>
    </div>
  );
}
