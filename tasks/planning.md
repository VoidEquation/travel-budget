# 여행 예산 관리 앱 - 기획 및 에이전트 작업 분배

## 기술 스택 결정

| 항목 | 선택 | 이유 |
|------|------|------|
| 플랫폼 | **PWA (Progressive Web App)** | Apple 개발자 등록 없이 iOS 홈 화면에 설치 가능, 오프라인 동작 |
| 프레임워크 | **React + TypeScript** | 컴포넌트 기반 UI, 타입 안전성 |
| 빌드 도구 | **Vite** | 빠른 개발 서버, PWA 플러그인 지원 |
| 데이터 저장 | **IndexedDB (Dexie.js)** | 브라우저 로컬 저장, 서버 불필요, 구조화된 데이터 |
| 스타일링 | **Tailwind CSS** | 모바일 퍼스트 반응형, 빠른 UI 구성 |
| 위치 정보 | **Web Geolocation API** | 브라우저 내장, 추가 라이브러리 불필요 |
| 배포 | **GitHub Pages 또는 Vercel (무료)** | 정적 호스팅, HTTPS 지원 (PWA 필수) |

---

## 데이터 모델

### Budget (예산)
```ts
interface Budget {
  id: string;
  totalAmount: number;        // 총 예산
  currency: string;           // 통화 (KRW, USD, etc.)
  pockets: {
    cash: number;             // 현금 주머니 예산
    qr: number;               // QR 주머니 예산
    card: number;             // 카드 주머니 예산
  };
  createdAt: Date;
  updatedAt: Date;
}
```

### Expense (지출)
```ts
interface Expense {
  id: string;
  amount: number;             // 지출 금액
  pocket: 'cash' | 'qr' | 'card';  // 주머니 종류
  memo?: string;              // 메모 (선택)
  location?: {                // GPS 위치 (선택)
    latitude: number;
    longitude: number;
    address?: string;         // 역지오코딩 주소 (선택)
  };
  category?: string;          // 카테고리 (식비, 교통, 숙소 등)
  createdAt: Date;
}
```

---

## 화면 구성 (총 5개 화면)

### 1. 대시보드 (메인)
- 총 예산 / 총 지출 / 남은 금액 요약 바
- 3개 주머니별 잔액 카드 (현금 / QR / 카드)
- 각 카드에 진행률 바 (사용 비율 시각화)
- 최근 지출 내역 리스트 (최근 5건)
- 하단 플로팅 버튼: 지출 추가

### 2. 지출 입력 (계산기 UI)
- 상단: 금액 디스플레이
- 계산기 키패드 (0-9, +, -, ×, ÷, C, =, 00, 000)
- 주머니 선택 탭 (현금 / QR / 카드)
- 메모 입력 필드 (한 줄 텍스트)
- GPS 위치 토글 버튼 (현재 위치 첨부 on/off)
- 카테고리 빠른 선택 (아이콘 버튼: 🍽 식비, 🚕 교통, 🏨 숙소, 🛍 쇼핑, 🎫 관광, 📦 기타)
- 저장 버튼

### 3. 주머니별 내역
- 상단 탭: 현금 / QR / 카드 / 전체
- 해당 주머니의 예산 / 지출 / 잔액 요약
- 지출 내역 리스트 (날짜별 그룹핑)
  - 각 항목: 금액, 카테고리 아이콘, 메모, 시간
  - 위치 정보 있으면 📍 아이콘 표시
- 항목 스와이프로 삭제

### 4. 예산 설정
- 총 예산 입력 (계산기 UI 재사용)
- 통화 선택
- 3개 주머니 예산 분배
  - 슬라이더 또는 직접 입력
  - 합계가 총 예산과 일치하도록 자동 조절
- 예산 재조정 (여행 중 주머니 간 금액 이동)

### 5. 설정
- 통화 변경
- 데이터 초기화
- 데이터 내보내기 (JSON)

---

## 에이전트별 작업 분배

### Agent 1: 프로젝트 초기 설정
**목표:** 프로젝트 뼈대 구성 및 PWA 설정

요청사항:
- Vite + React + TypeScript 프로젝트 생성
- Tailwind CSS 설정
- PWA 설정 (vite-plugin-pwa)
  - manifest.json (앱 이름, 아이콘, 테마 색상)
  - Service Worker (오프라인 캐싱)
  - iOS Safari 메타 태그 (apple-mobile-web-app-capable 등)
- 기본 라우팅 설정 (react-router-dom, hash router 사용 - GitHub Pages 호환)
- Dexie.js 설치 및 DB 스키마 정의 (위 데이터 모델 기반)
- 기본 레이아웃 컴포넌트 (하단 네비게이션 바, 헤더)
- 모바일 뷰포트 설정 (safe-area-inset 등 iPhone 대응)

산출물: 실행 가능한 빈 프로젝트 (각 화면은 빈 페이지로 라우팅만 연결)

---

### Agent 2: 계산기 UI 컴포넌트
**목표:** 금액 입력용 계산기 컴포넌트 개발

요청사항:
- 계산기 디스플레이 (입력 중인 숫자, 연산 결과)
- 숫자 키패드: 0-9, 00, 000, 소수점
- 연산 키: +, -, C(전체 삭제), ⌫(한자리 삭제)
- 확인 버튼 (금액 확정 콜백)
- 천 단위 콤마 포맷팅
- 터치 피드백 (햅틱 진동 - navigator.vibrate)
- iOS에서 자연스러운 터치 반응 (active state, 딜레이 제거)
- 컴포넌트 props: `onConfirm(amount: number)`, `initialValue?: number`

산출물: 독립적으로 테스트 가능한 Calculator 컴포넌트

---

### Agent 3: 대시보드 화면
**목표:** 메인 대시보드 UI 및 로직

요청사항:
- 총 예산 / 총 지출 / 잔액 요약 영역
- 3개 주머니 카드 (각각 예산, 지출, 잔액, 사용률 프로그레스 바)
  - 사용률 50% 이상 노란색, 80% 이상 빨간색
- 최근 지출 5건 리스트
- 지출 추가 플로팅 버튼 (→ 지출 입력 화면으로 이동)
- Dexie.js에서 실시간 데이터 조회 (useLiveQuery)
- 데이터 없을 때 빈 상태(empty state) UI

산출물: 대시보드 페이지 컴포넌트

---

### Agent 4: 지출 입력 화면
**목표:** 지출 등록 전체 플로우

요청사항:
- Agent 2의 계산기 컴포넌트 활용
- 주머니 선택 UI (현금/QR/카드 탭 or 세그먼트 컨트롤)
- 카테고리 선택 (아이콘 그리드: 식비, 교통, 숙소, 쇼핑, 관광, 기타)
- 메모 입력 (한 줄 텍스트 input)
- GPS 위치 첨부 토글
  - 활성화 시 Geolocation API로 현재 좌표 취득
  - 위치 취득 중 로딩 표시
  - 권한 거부 시 안내 메시지
- 저장 시 Dexie.js에 Expense 레코드 삽입
- 저장 완료 후 대시보드로 이동

산출물: 지출 입력 페이지 컴포넌트

---

### Agent 5: 주머니별 내역 화면
**목표:** 지출 내역 조회 및 관리

요청사항:
- 상단 탭: 전체 / 현금 / QR / 카드
- 선택된 주머니의 예산/지출/잔액 요약 바
- 지출 리스트 (날짜별 섹션 구분)
  - 각 항목: 카테고리 아이콘, 금액, 메모, 시간
  - 위치 정보 있으면 📍 표시 (탭하면 지도 앱으로 이동)
- 스와이프 삭제 (확인 다이얼로그 포함)
- 항목 탭 시 상세 보기 (수정 가능)
- 빈 상태 UI

산출물: 내역 페이지 컴포넌트

---

### Agent 6: 예산 설정 화면
**목표:** 예산 설정 및 주머니 간 금액 조절

요청사항:
- 총 예산 입력 (계산기 UI 재사용)
- 통화 선택 드롭다운 (KRW, USD, JPY, EUR, THB, VND 등 여행 주요 통화)
- 3개 주머니 예산 분배 UI
  - 각 주머니 금액 직접 입력 또는 비율 슬라이더
  - 합계 != 총 예산이면 경고 표시
  - "균등 분배" 버튼
- 예산 재조정 모드: 주머니 간 금액 이동
  - 출발 주머니 선택 → 금액 입력 → 도착 주머니 선택
- Dexie.js에 Budget 레코드 저장/갱신

산출물: 예산 설정 페이지 컴포넌트

---

### Agent 7: 마무리 및 배포
**목표:** 통합, 테스트, 배포

요청사항:
- 전체 컴포넌트 통합 및 라우팅 연결 확인
- iOS Safari PWA 테스트 체크리스트 확인
  - 홈 화면 추가 시 전체화면 모드
  - 상태바 스타일
  - safe-area 패딩
  - 스플래시 스크린
- GitHub Pages 배포 설정 (vite.config.ts base 경로)
- 또는 Vercel 배포 (vercel.json 설정)
- 빌드 및 배포 스크립트

산출물:
- 배포된 PWA URL
- `docs/install-guide.md` — 아이폰 설치 및 사용 가이드 문서
  - **설치 방법 A: 무료 호스팅 배포 (추천)**
    - Vercel 또는 GitHub Pages에 배포 → HTTPS 자동 제공
    - 폰 Safari에서 배포 URL 접속 → 공유 버튼 → "홈 화면에 추가"
    - 장점: PC 없이 URL만으로 재설치 가능, 여행 중에도 접근 가능
  - **설치 방법 B: 로컬 개발 서버 + 터널링 (개발/테스트용)**
    - 로컬 PC에서 `npx vite` 실행
    - `ngrok` 또는 `cloudflare tunnel`로 임시 HTTPS URL 생성
    - 폰에서 해당 URL 접속 → 홈 화면에 추가
    - 주의: 로컬 HTTP(http://192.168.x.x)로는 PWA 설치 불가 (HTTPS 필수)
  - 위치 권한 허용 방법
  - 오프라인 사용 안내
  - 데이터 백업/내보내기 방법
  - 알려진 제한사항 (iOS Safari PWA 특성: 푸시 알림 제한 등)
  - FAQ (데이터 삭제 시 복구, 브라우저 캐시 삭제 시 주의사항 등)

---

## 작업 순서 및 의존성

```
Agent 1 (프로젝트 설정)
  ├──→ Agent 2 (계산기 UI)  ──→ Agent 4 (지출 입력) ──┐
  ├──→ Agent 3 (대시보드)                               ├──→ Agent 7 (통합/배포)
  ├──→ Agent 5 (내역 화면)                              │
  └──→ Agent 6 (예산 설정) ────────────────────────────┘
```

- **Agent 1**이 먼저 완료되어야 나머지 착수 가능
- **Agent 2**가 완료되어야 Agent 4, 6에서 계산기 컴포넌트 사용 가능
- **Agent 3, 5, 6**은 병렬 진행 가능
- **Agent 7**은 모든 에이전트 완료 후 진행

---

## 핵심 기술 참고사항

### PWA iOS 대응
- `<meta name="apple-mobile-web-app-capable" content="yes">`
- `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`
- `<link rel="apple-touch-icon" href="/icon-192.png">`
- `env(safe-area-inset-bottom)` 으로 하단 여백 처리

### 오프라인 동작
- Service Worker로 앱 셸 캐싱 (HTML, CSS, JS, 아이콘)
- 데이터는 IndexedDB에 저장 → 서버 통신 없음 → 완전 오프라인 동작

### GPS 위치
- `navigator.geolocation.getCurrentPosition()` 사용
- HTTPS 필수 (PWA 배포 시 자동 충족)
- 위치 권한은 사용자 선택적 (토글)
