# Time & Pay

> **24시간 일과 타임라인 위에 소비 시점을 기록하는 일과·지출 결합형 개인 소비 트래커**

[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.3-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-13.5-DD2C00?logo=firebase&logoColor=white)](https://firebase.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981.svg)](./LICENSE)

**[라이브 데모 바로가기 → https://time-and-pay-zeta.vercel.app](https://time-and-pay-zeta.vercel.app)**

---

## 프로젝트 소개

기존 가계부는 **"무엇에 얼마를 썼는지"** 만 영수증처럼 나열하기 때문에, 소비가 발생한 **생활 맥락(언제, 어떤 활동 중에 돈을 썼는지)** 을 파악하기 어렵습니다. 같은 ₩4,500 커피라도 출근길 루틴인지, 오후 과제 중 집중력 저하 간식인지에 따라 소비의 의미는 달라집니다.

**Time & Pay**는 하루 24시간 세로형 일과 타임라인 위에 지출 내역을 **핀(마커)** 으로 직접 결합하여, **시간(Cool) × 소비(Warm)** 의 대비 속에서 활동 유형과 소비 습관 사이의 연결고리를 직관적으로 시각화하고 월간 예산 관리를 돕는 웹 애플리케이션입니다.

### 핵심 가치
- **생활 맥락 기반 소비 추적**: 지출 시각을 기준으로 해당 시간대의 일과 유형(`학업·업무·휴식·외출·모임` 등)과 자동 연결
- **낮은 기록 마찰**: 1클릭 빠른 입력 프리셋, 빈 시간대 클릭, 15분 스냅 드래그 앤 드롭, 5초 `되돌리기(Undo)` 토스트 지원
- **가입 없는 즉시 체험**: 원클릭 **30일 샘플 체험 모드**로 별도 계정 없이 모든 핵심 UI와 차트를 바로 탐색·편집 가능
- **입체적인 소비 분석**: 일일 예산 페이스메이커, 1~31일 추이, 24시간대별 소비 집중도, 감정·요일·일과 기반 자동 패턴 진단 제공

---

## 주요 기능

### 1. 인터랙티브 랜딩 & 무장벽 30일 샘플 체험 (`/`)
- 랜딩 페이지에서 **인터랙티브 타임라인 프리뷰**, 기능 벤토 쇼케이스, 페르소나별 활용 예시(대학생·직장인·프리랜서), FAQ 제공
- **`샘플 예시로 바로 체험하기`** 클릭 시 Firebase 로그인 없이 브라우저 `localStorage` 기반으로 최근 30일 치 가상 데이터(일과·지출·예산·프리셋·회고)를 즉시 로드
- 체험 중 모든 추가·수정·삭제·드래그 편집이 가능하며, 상단 배너에서 언제든 **`샘플 초기화`** 또는 개인 계정 전환 가능

### 2. 24시간 일과·지출 결합 타임라인 (`/dashboard`)
- **세로형 24시간 타임라인 (`00:00 ~ 24:00`)**: 8종 일과 유형(`수면·학업·업무·식사·휴식·외출·모임·운동·이동·기타`) 블록과 8종 지출 카테고리(`식비·카페·간식·교통비·쇼핑·문화·여가·생활·생필품·고정비·구독·기타`) 핀을 한 화면에 결합 표시
- **일과–지출 자동 매칭 & 수동 오버라이드**: 지출 시각이 포함된 일과 블록의 활동 유형을 자동 연결(일과가 없으면 `일과 외`)하며, 사용자가 직접 지정한 활동 유형은 일과가 변경되어도 보존
- **시간 무결성 & 자정 자동 분할**: 동일 날짜 내 일과 겹침을 방지하고, 자정(`00:00`)을 넘기는 일정(예: `23:00 ~ 다음 날 01:30`)은 당일과 익일 두 블록으로 자동 분할(`splitGroupId`)
- **드래그 앤 드롭 & 클러스터링**: 15분 스냅 단위 블록 이동·리사이즈 및 지출 핀 시각 이동 지원(모바일은 롱프레스로 스크롤과 충돌 방지). 근접 시간대 다중 지출은 `+N건` 클러스터 칩으로 깔끔하게 묶어 표시
- **빠른 입력 프리셋 & 5초 Undo**: 기본 + 커스텀(최대 20개) 일과/지출 프리셋을 1클릭으로 등록하고, 실수 시 하단 토스트의 `되돌리기(Undo)`로 즉시 취소
- **일일 예산 페이스메이커**: 월 목표 예산과 남은 일수를 계산해 오늘의 권장 지출 한도와 소진율(`여유 / 한도 임박 / 한도 초과`)을 실시간으로 안내
- **일별 한 줄 회고**: 날짜별 최대 300자 회고 텍스트와 3단계 기분 태그(`만족 · 보통 · 아쉬움`) 기록

### 3. 월간 통계 · 24시간 집중도 · 자동 패턴 진단 (`/monthly`)
- **3대 KPI 요약 카드**: 이번 달 총 지출액(전월 대비 증감), 목표 예산 대비 잔여 금액 및 소진율, 경과 일수 기준 일평균 지출액
- **1일~31일 일별 지출 그래프**: `총액 막대` ↔ `활동 유형별 누적 막대` 전환 지원. 특정 날짜 막대를 클릭하면 해당 날짜의 `/dashboard?date=YYYY-MM-DD` 타임라인으로 즉시 이동
- **24시간대별 소비 집중도 차트 (`00시–24시`)**: 한 달 지출을 시간대별로 집계해 `집중도 막대 / 활동별 누적 / 카테고리별 누적` 3가지 뷰로 시각화하고, 4개 시간대(새벽·오전·오후·저녁·밤) 요약 및 시간대별 세부 지출 드로어 제공
- **소비 비중 도넛 차트 & 세부 예산 현황**: `활동 유형별 비중` ↔ `지출 카테고리별 비중` 전환과 카테고리별 예산 소진율 진행바 제공
- **나의 소비 패턴 진단**: 일과 맥락 비중, 기분(`만족/보통/아쉬움`)별 평균 지출 비교, 주말 vs 평일 소비 차이, 피크 시간대, 핵심 카테고리, 1만 원 이하 소액 지출 빈도를 자동 분석해 한 줄 인사이트로 요약

### 4. 월간 목표 예산 관리 (`/budgets`)
- **월 총 목표 예산**과 **8개 카테고리별 세부 예산** 설정 및 추적
- 예산이 설정되지 않은 월은 직전 설정 월의 예산을 자동 이월해 표시
- 소진율에 따른 직관적인 3단계 시각 피드백: `0~79% 정상(초록)` · `80~99% 주의(주황)` · `100% 이상 초과(적색)`

### 5. 주간 기본 타임라인 · 프로필 · 테마 · 내보내기 (`/settings`)
- **주간 기본 타임라인 템플릿 (로그인 전용)**: 월~일 요일별 반복 일과를 미리 구성하고 `평일 일괄 복사`, `주말 복사`, `특정 날짜를 템플릿으로 저장` 지원. 대시보드에서 오늘 또는 이번 주 전체에 `빈 시간대만 채우기` / `기존 일과 덮어쓰기`(기존 지출 핀 보존 + 활동 자동 재매칭 + 5초 Undo)로 원클릭 적용
- **인증 & 인앱 프로필 편집**: Firebase Auth(이메일/비밀번호 + Google 소셜 로그인) 지원, Firestore 사용자별 데이터 격리, 닉네임 및 프로필 이미지(파일 업로드/URL) 편집 가능
- **라이트 / 다크 모드**: Clean Fintech + Bento Grid 기반의 라이트·다크 테마 지원 (초기 로드 FOUC 방지)
- **CSV / JSON 데이터 내보내기**: 선택한 월 또는 전체 기간의 지출·일과 CSV(Excel 한글 호환 **UTF-8 BOM** 및 RFC 4180 이스케이프 적용) 및 전체 백업 JSON 다운로드

---

## 화면 구성 (Routes)

| 경로 | 설명 | 비고 |
| :--- | :--- | :--- |
| `/` | 인터랙티브 랜딩 페이지 & 로그인/회원가입·샘플 체험 진입 | 공개 페이지 |
| `/dashboard` | 24시간 일과·지출 타임라인, 일일 예산 페이스메이커, 빠른 프리셋, 일별 회고 | `?date=YYYY-MM-DD` 지원 |
| `/monthly` | 월간 KPI, 1~31일 추이, 24시간 소비 집중도, 비중 도넛, 소비 패턴 진단 | `?month=YYYY-MM` 지원 |
| `/budgets` | 월 총 예산 및 8개 지출 카테고리별 세부 예산 설정·소진율 관리 | `?month=YYYY-MM` 지원 |
| `/settings` | 주간 기본 시간표(로그인 전용), 프리셋 관리, 테마 전환, CSV/JSON 내보내기, 계정 관리 | 로그인 / 체험 모드 |
| `/api/health` | 서버 상태 확인용 헬스체크 엔드포인트 | `GET` JSON 응답 |

---

## 기술 스택 & 아키텍처

| 영역 | 기술 |
| :--- | :--- |
| **Framework** | Next.js 16 (`App Router`, `Turbopack`, `cacheComponents`, `partialPrefetching`) |
| **Language & UI** | React 19, TypeScript 5, Tailwind CSS 4, Lucide React, Pretendard 폰트 |
| **Auth & Database** | Firebase Auth (Email/Password, Google), Cloud Firestore, Firebase Analytics |
| **SEO & Metadata** | Next.js Metadata API, 라우트별 동적 Open Graph 이미지(`opengraph-image.tsx`), `sitemap.ts`, `robots.ts`, `manifest.ts` |
| **Deploy** | Vercel |

### 저장소 어댑터 패턴 (`lib/repository.ts`)
UI 컴포넌트와 도메인 로직은 구체적인 저장소에 의존하지 않고 공통 `DataRepository` 인터페이스를 통해 동작합니다.
- **`FirestoreRepository`**: 로그인 사용자의 데이터를 `users/{uid}/...` 하위 컬렉션(`routines`, `expenses`, `presets`, `weeklyTemplates`, `budgets`, `reflections`)에 격리 저장하며, [`firestore.rules`](./firestore.rules)로 본인 `uid` 외 접근을 차단합니다.
- **`LocalDemoRepository`**: 샘플 체험 모드 시 브라우저 `localStorage`에서 최근 30일 치 결정론적 가상 데이터를 읽고 쓰며, 실제 로그인 모드와 동일한 화면·차트·드래그 로직을 코드 중복 없이 실행합니다.

---

## 프로젝트 구조

```text
.
├── app/
│   ├── api/health/          # 헬스체크 API (/api/health)
│   ├── budgets/             # 월간 예산 관리 페이지 & 동적 OG 이미지
│   ├── dashboard/           # 24시간 일과·지출 타임라인 워크스페이스 & 동적 OG 이미지
│   ├── monthly/             # 월간 통계·24h 집중도·패턴 진단 페이지 & 동적 OG 이미지
│   ├── settings/            # 주간 기본 시간표·프리셋·테마·내보내기 페이지 & 동적 OG 이미지
│   ├── layout.tsx           # 루트 레이아웃, SEO 메타데이터, 테마 초기화 스크립트
│   ├── page.tsx             # 랜딩 페이지 진입점
│   ├── manifest.ts          # 웹 앱 매니페스트
│   ├── robots.ts            # 검색엔진 크롤링 정책
│   └── sitemap.ts           # 사이트맵 생성
├── assets/fonts/            # OG 이미지 렌더링용 Pretendard 폰트
├── components/
│   ├── dashboard/           # Timeline24h, BudgetPacemakerBox, EntryFormPanel, QuickPresetsCard, DailyReflectionCard, ApplyTemplateModal
│   ├── insights/            # SpendingInsightsCard (자동 소비 패턴 진단)
│   ├── landing/             # LandingPage, InteractiveTimelinePreview, FeatureBentoGrid, LandingAuthCard
│   ├── layout/              # AppShell, Header, Footer
│   ├── monthly/             # HourlySpendingChart (24시간대별 소비 집중도 차트)
│   ├── profile/             # ProfileEditModal (닉네임·프로필 이미지 편집)
│   ├── providers/           # AppProviders, AppSessionProvider, ThemeProvider, ToastProvider
│   └── ui/                  # Button, Card, Modal, ActivityIcon, UserAvatar
├── constants/               # 일과/지출 카테고리, 기본 프리셋, 랜딩 FAQ, 내비게이션 상수
├── docs/                    # 기획·디자인 문서 (PRD.md, DESIGN.md)
├── hooks/                   # 클라이언트 커스텀 훅
├── lib/                     # 도메인 로직, 저장소 어댑터, 인사이트 엔진, 샘플 데이터, Firebase, CSV/JSON 내보내기, SEO/OG 유틸
├── types/                   # 공용 TypeScript 도메인 모델 정의
├── firestore.rules          # 사용자 uid 기반 Firestore 보안 규칙
└── .env.example             # 환경 변수 템플릿
```

---

## 시작하기 (Getting Started)

### 1. 사전 요구사항
- Node.js 20 이상
- npm

### 2. 설치 및 실행

```bash
# 1. 저장소 클론
git clone https://github.com/ygwon949-prog/time-and-pay.git
cd time-and-pay

# 2. 의존성 설치
npm install

# 3. 환경 변수 파일 생성
cp .env.example .env.local

# 4. 개발 서버 실행
npm run dev
```

개발 서버 실행 후 [http://localhost:3000](http://localhost:3000) 에서 앱을 확인할 수 있습니다.

> **Tip**: Firebase 환경 변수를 아직 설정하지 않았더라도, 로컬에서 **`샘플 예시로 바로 체험하기`** 모드를 통해 30일 가상 데이터 기반의 모든 핵심 기능을 즉시 실행해 볼 수 있습니다.

### 3. 환경 변수 설정 (`.env.local`)

개인 계정 로그인 및 Cloud Firestore 동기화를 사용하려면 [Firebase Console](https://console.firebase.google.com/)에서 프로젝트를 생성하고 **Authentication(이메일/비밀번호, Google)** 및 **Cloud Firestore**를 활성화한 뒤 `.env.local`에 값을 입력하세요.

| 변수명 | 필수 여부 | 설명 |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_APP_NAME` | 선택 | 앱 표시 이름 (기본값: `Time & Pay`) |
| `NEXT_PUBLIC_APP_URL` | 선택 | 프로덕션 배포 URL (SEO canonical 및 Open Graph 기준 URL) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase 사용 시 필수 | Firebase Web API Key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase 사용 시 필수 | Firebase Auth Domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase 사용 시 필수 | Firebase Project ID |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | 선택 | Firebase Storage Bucket |
| `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID` | 선택 | Firebase Messaging Sender ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase 사용 시 필수 | Firebase App ID |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | 선택 | Firebase Analytics Measurement ID |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | 선택 | Google Search Console 소유권 확인 코드 |
| `NEXT_PUBLIC_NAVER_SITE_VERIFICATION` | 선택 | Naver Search Advisor 소유권 확인 코드 |

#### Firestore 보안 규칙 배포 (선택)
Firebase CLI를 사용하는 경우, 프로젝트 루트의 [`firestore.rules`](./firestore.rules)를 그대로 배포해 `users/{uid}` 단위 데이터 격리를 적용할 수 있습니다.

```bash
firebase deploy --only firestore:rules
```

---

## 주요 스크립트

```bash
npm run dev    # Turbopack 기반 개발 서버 실행
npm run build  # TypeScript 검사 및 프로덕션 빌드
npm run start  # 프로덕션 서버 실행
npm run lint   # ESLint 정적 분석 실행
```

---

## 참고 문서

- **[PRD.md](./docs/PRD.md)** — 기능 정의서, 사용자 시나리오, 데이터 모델, 엣지 케이스 규칙
- **[DESIGN.md](./docs/DESIGN.md)** — Clean Fintech + Bento Grid UI/UX 디자인 시스템 및 컬러 토큰 명세

---

## 라이선스

이 프로젝트는 [MIT License](./LICENSE)에 따라 배포됩니다.
