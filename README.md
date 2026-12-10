# Time & Pay

근무 시간 기록 및 급여 관리를 위한 [Next.js](https://nextjs.org) + TypeScript 프로젝트입니다.

## Project Structure

```text
.
├── app/                 # App Router 페이지, 레이아웃, 에러/로딩/404, API 라우트
│   ├── api/health/      # 헬스체크 API 엔드포인트 (/api/health)
│   ├── error.tsx        # 루트 에러 경계
│   ├── globals.css      # 전역 스타일 및 Tailwind CSS 설정
│   ├── layout.tsx       # 루트 레이아웃 (Header / Footer)
│   ├── loading.tsx      # 루트 로딩 UI
│   ├── not-found.tsx    # 404 페이지
│   └── page.tsx         # 홈 페이지
├── components/
│   ├── layout/          # 공통 레이아웃 컴포넌트 (Header, Footer)
│   └── ui/              # 재사용 기본 UI 컴포넌트 (Button, Card)
├── constants/           # 앱 전역 상수 및 내비게이션 설정
├── hooks/               # 클라이언트 커스텀 훅
├── lib/                 # 공통 유틸리티 및 포맷터 함수
├── public/              # 정적 에셋
├── types/               # 공용 TypeScript 타입 정의
└── .env.example         # 환경 변수 템플릿
```

## Getting Started

```bash
npm run dev
```

개발 서버 실행 후 [http://localhost:3000](http://localhost:3000) 에서 확인할 수 있습니다.

## Scripts

- `npm run dev`: 개발 서버 실행
- `npm run build`: TypeScript 검사 및 프로덕션 빌드
- `npm run start`: 프로덕션 서버 실행
- `npm run lint`: ESLint 검사
