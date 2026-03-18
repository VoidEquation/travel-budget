---
name: integration
description: "통합 및 배포. 전체 통합, 설정 화면, iOS PWA 점검, 배포, 설치 가이드. 트리거: /integration, 통합, 배포"
---

# Integration — 통합 및 배포 스킬

## 워크플로우

### Step 1: 통합 확인
- 모든 페이지 컴포넌트가 라우팅에 연결되어 있는지 확인
- import 경로 오류 수정
- `npm run build` 성공 확인

### Step 2: 설정 화면 구현
`src/pages/Settings.tsx`:
- 통화 변경 (현재 통화 표시, 변경 시 BudgetSettings로 이동)
- 데이터 초기화 (확인 다이얼로그 → `db.delete()`)
- 데이터 내보내기:
  ```ts
  const exportData = async () => {
    const budgets = await db.budgets.toArray();
    const expenses = await db.expenses.toArray();
    const json = JSON.stringify({ budgets, expenses }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travel-budget-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };
  ```
- 앱 정보 (버전, 제작자)

### Step 3: iOS PWA 점검
체크리스트:
- [ ] `manifest.json` 아이콘 (192x192, 512x512)
- [ ] `apple-mobile-web-app-capable` 메타 태그
- [ ] `apple-mobile-web-app-status-bar-style` 메타 태그
- [ ] `apple-touch-icon` 링크
- [ ] `viewport-fit=cover` + safe-area 패딩
- [ ] 오프라인 동작 (Service Worker 캐싱)
- [ ] 스플래시 스크린 (apple-touch-startup-image)

### Step 4: 배포 설정
**GitHub Pages:**
- `vite.config.ts`에 `base: '/travel/'` (리포 이름에 맞게)
- `package.json`에 `"deploy": "npm run build && gh-pages -d dist"` 스크립트
- `npm install -D gh-pages`

**또는 Vercel:**
- `vercel.json` 설정 (SPA rewrite)

### Step 5: 설치 가이드 작성
`docs/install-guide.md`:
- 배포 방법 A: 무료 호스팅 (Vercel/GitHub Pages)
- 배포 방법 B: 로컬 + 터널링 (개발용)
- iPhone 설치 방법 (Safari → 공유 → 홈 화면에 추가)
- 위치 권한 허용
- 오프라인 사용
- 데이터 백업/내보내기
- FAQ

## 출력 규칙
- 빌드 에러 0개 확인
- 설치 가이드는 비개발자도 따라할 수 있도록 스크린샷 위치 안내 포함
