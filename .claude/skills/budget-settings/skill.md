---
name: budget-settings
description: "예산 설정 화면 구현. 총 예산, 통화 선택, 주머니 분배, 재조정. 트리거: /budget-settings, 예산 설정"
---

# Budget Settings — 예산 설정 화면 스킬

## 워크플로우

### Step 1: 화면 모드 결정
- 예산이 없으면: 초기 설정 모드
- 예산이 있으면: 수정 모드 (기존 값 프리로드)

### Step 2: 통화 선택
```ts
const currencies = [
  { code: 'KRW', name: '원', symbol: '₩' },
  { code: 'USD', name: '달러', symbol: '$' },
  { code: 'JPY', name: '엔', symbol: '¥' },
  { code: 'EUR', name: '유로', symbol: '€' },
  { code: 'THB', name: '바트', symbol: '฿' },
  { code: 'VND', name: '동', symbol: '₫' },
  { code: 'CNY', name: '위안', symbol: '¥' },
  { code: 'GBP', name: '파운드', symbol: '£' },
  { code: 'TWD', name: '대만달러', symbol: 'NT$' },
  { code: 'PHP', name: '페소', symbol: '₱' },
];
```
- 드롭다운 또는 바텀시트 선택

### Step 3: 총 예산 입력
- Calculator 컴포넌트 활용
- 확인 누르면 총 예산 확정
- 확정 후 주머니 분배 단계로

### Step 4: 주머니 분배
- 3개 주머니별 금액 입력 (각각 탭하면 Calculator 열림)
- 또는 비율 슬라이더 (간단한 range input)
- 합계 표시: `현금 + QR + 카드 = ???`
  - 총 예산과 일치하면 초록색 ✓
  - 불일치면 빨간색 경고 + 차액 표시
- "균등 분배" 버튼: 총 예산 / 3 (나머지는 첫 주머니에)

### Step 5: 예산 재조정
- "주머니 간 이동" 버튼
- 플로우: 출발 주머니 선택 → 금액 입력 → 도착 주머니 선택
- 출발 주머니 잔액 이상 이동 불가 경고

### Step 6: 저장
```ts
const handleSave = async () => {
  const budget: Budget = {
    id: existingBudget?.id || crypto.randomUUID(),
    totalAmount,
    currency: selectedCurrency,
    pockets: { cash, qr, card },
    createdAt: existingBudget?.createdAt || new Date(),
    updatedAt: new Date(),
  };
  await db.budgets.put(budget);
  navigate('/');
};
```

## 출력 규칙
- `src/pages/BudgetSettings.tsx` 단일 파일
- Calculator 컴포넌트 import from `../components/Calculator`
- 저장 후 대시보드로 이동
