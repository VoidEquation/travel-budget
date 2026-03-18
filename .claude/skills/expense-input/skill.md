---
name: expense-input
description: "지출 입력 화면 구현. 계산기로 금액 입력, 주머니/카테고리 선택, 메모, GPS 위치. 트리거: /expense-input, 지출 입력"
---

# Expense Input — 지출 입력 화면 스킬

## 워크플로우

### Step 1: 화면 레이아웃
상단부터:
1. 주머니 선택 (세그먼트 컨트롤)
2. 카테고리 선택 (아이콘 그리드)
3. 메모 입력 + GPS 토글
4. 계산기 (하단, 화면의 ~60% 차지)

### Step 2: 주머니 선택
- 3개 세그먼트: 현금 💵 / QR 📱 / 카드 💳
- 기본 선택: 현금
- 선택 시 배경색 변경

### Step 3: 카테고리 선택
- 아이콘 그리드 (3x2):
  - 🍽 식비, 🚕 교통, 🏨 숙소
  - 🛍 쇼핑, 🎫 관광, 📦 기타
- 기본 선택: 없음 (선택 필수 아님)
- 선택 시 아이콘 강조

### Step 4: 메모 & GPS
- 메모: 한 줄 텍스트 input, placeholder "메모 (선택)"
- GPS 토글:
  ```ts
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [location, setLocation] = useState<{lat: number; lng: number} | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  ```
  - 토글 ON → `navigator.geolocation.getCurrentPosition()` 호출
  - 로딩 중 스피너 표시
  - 성공: 좌표 저장, "위치 저장됨 ✓" 표시
  - 실패/거부: "위치를 가져올 수 없습니다" 안내

### Step 5: 계산기 연동
- `Calculator` 컴포넌트 import
- `onConfirm` 콜백에서 저장 로직 실행

### Step 6: 저장 로직
```ts
const handleSave = async (amount: number) => {
  await db.expenses.add({
    id: crypto.randomUUID(),
    amount,
    pocket: selectedPocket,
    memo: memo || undefined,
    location: location ? { latitude: location.lat, longitude: location.lng } : undefined,
    category: selectedCategory || undefined,
    createdAt: new Date(),
  });
  navigate('/');
};
```

## 출력 규칙
- `src/pages/ExpenseInput.tsx` 단일 파일
- Calculator 컴포넌트 import from `../components/Calculator`
- 저장 후 `navigate('/')` 로 대시보드 이동
