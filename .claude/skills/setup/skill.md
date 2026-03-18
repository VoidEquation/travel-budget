---
name: setup
description: "프로젝트 초기 설정. Vite+React+TS 생성, PWA, Tailwind, Dexie DB, 라우팅, 레이아웃. 트리거: /setup, 프로젝트 초기 설정"
---

# Setup — 프로젝트 초기 설정 스킬

## 워크플로우

### Step 1: 프로젝트 생성
```bash
npm create vite@latest . -- --template react-ts
npm install
```

### Step 2: 의존성 설치
```bash
npm install react-router-dom dexie dexie-react-hooks
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa
```

### Step 3: Tailwind CSS 설정
- `vite.config.ts`에 `@tailwindcss/vite` 플러그인 추가
- `src/index.css`에 `@import "tailwindcss"` 추가

### Step 4: PWA 설정
`vite.config.ts`에 `VitePWA` 플러그인 설정:
- `registerType: 'autoUpdate'`
- `manifest`: 앱 이름 "여행 예산", 테마 색상, 아이콘
- `workbox`: 런타임 캐싱 전략

`index.html`에 iOS Safari 메타 태그:
```html
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

### Step 5: 데이터베이스 스키마
`src/db.ts` 생성 — Dexie.js DB 정의:
```ts
import Dexie, { type EntityTable } from 'dexie';

interface Budget {
  id: string;
  totalAmount: number;
  currency: string;
  pockets: { cash: number; qr: number; card: number };
  createdAt: Date;
  updatedAt: Date;
}

interface Expense {
  id: string;
  amount: number;
  pocket: 'cash' | 'qr' | 'card';
  memo?: string;
  location?: { latitude: number; longitude: number; address?: string };
  category?: string;
  createdAt: Date;
}

const db = new Dexie('TravelBudgetDB') as Dexie & {
  budgets: EntityTable<Budget, 'id'>;
  expenses: EntityTable<Expense, 'id'>;
};

db.version(1).stores({
  budgets: 'id, createdAt',
  expenses: 'id, pocket, category, createdAt',
});

export type { Budget, Expense };
export { db };
```

### Step 6: 라우팅 설정
`src/App.tsx` — HashRouter 기반 5개 화면 라우팅:
- `/` → Dashboard
- `/add` → ExpenseInput
- `/history` → History
- `/budget` → BudgetSettings
- `/settings` → Settings

### Step 7: 기본 레이아웃
- `src/components/Layout.tsx` — 하단 네비게이션 바 + 헤더 + 콘텐츠 영역
- 하단 네비게이션: 대시보드, 내역, 예산, 설정 (4개 탭)
- `env(safe-area-inset-bottom)` 하단 여백 처리

### Step 8: 빈 페이지 생성
- `src/pages/Dashboard.tsx`
- `src/pages/ExpenseInput.tsx`
- `src/pages/History.tsx`
- `src/pages/BudgetSettings.tsx`
- `src/pages/Settings.tsx`

## 검증
- `npm run dev` 실행 후 각 라우트 접근 가능 확인
- TypeScript 에러 없음 확인
- Tailwind 스타일 적용 확인

## 산출물
실행 가능한 빈 프로젝트 — 각 화면은 빈 페이지로 라우팅만 연결
