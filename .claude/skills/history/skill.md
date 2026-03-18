---
name: history
description: "주머니별 내역 화면 구현. 탭 필터, 날짜별 그룹핑, 스와이프 삭제, 상세/수정. 트리거: /history, 내역 화면"
---

# History — 주머니별 내역 화면 스킬

## 워크플로우

### Step 1: 탭 필터
- 상단 탭: 전체 / 현금 / QR / 카드
- 탭 선택에 따라 Dexie 쿼리 필터링
- `useLiveQuery`로 실시간 반영

### Step 2: 요약 바
선택된 주머니(또는 전체)의:
- 예산 / 지출 / 잔액
- 간단한 프로그레스 바

### Step 3: 날짜별 그룹핑
```ts
// expenses를 날짜별로 그룹핑
const grouped = expenses.reduce((acc, exp) => {
  const date = exp.createdAt.toLocaleDateString('ko-KR');
  if (!acc[date]) acc[date] = [];
  acc[date].push(exp);
  return acc;
}, {} as Record<string, Expense[]>);
```
- 섹션 헤더: "2026년 3월 17일 (화)" 형식
- 섹션별 소계 표시

### Step 4: 지출 항목 UI
각 항목:
- 좌측: 카테고리 아이콘
- 중앙: 금액 (굵게) + 메모 (회색 작게)
- 우측: 시간 (HH:mm) + 📍 (위치 있을 때)
- 📍 클릭 시: iOS는 Apple Maps, 기타는 Google Maps로 이동
  ```ts
  const openMap = (lat: number, lng: number) => {
    const url = `https://maps.apple.com/?q=${lat},${lng}`;
    window.open(url, '_blank');
  };
  ```

### Step 5: 스와이프 삭제
- 터치 이벤트 기반 좌측 스와이프
- 스와이프 시 빨간 삭제 영역 노출
- 삭제 확인 다이얼로그 (confirm 또는 커스텀 모달)
- 확인 시 `db.expenses.delete(id)`

### Step 6: 상세 보기 / 수정
- 항목 탭 시 상세 모달 또는 인라인 확장
- 금액, 카테고리, 메모 수정 가능
- 수정 완료 시 `db.expenses.update(id, changes)`

### Step 7: 빈 상태
- "아직 지출 내역이 없어요"
- 지출 추가 버튼

## 출력 규칙
- `src/pages/History.tsx` 단일 파일 (서브 컴포넌트 분리 가능)
- 스와이프는 외부 라이브러리 없이 구현
- 삭제 확인은 반드시 포함
