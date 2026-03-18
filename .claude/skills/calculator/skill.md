---
name: calculator
description: "계산기 UI 컴포넌트 개발. 숫자 키패드, 연산, 포맷팅, 터치 피드백. 트리거: /calculator, 계산기 컴포넌트"
---

# Calculator — 계산기 UI 컴포넌트 스킬

## 워크플로우

### Step 1: 컴포넌트 인터페이스 정의
```ts
interface CalculatorProps {
  onConfirm: (amount: number) => void;
  initialValue?: number;
}
```

### Step 2: 계산기 로직 구현
`src/components/Calculator.tsx`:

**디스플레이:**
- 입력 중인 숫자를 천 단위 콤마 포맷팅으로 표시
- 연산 진행 중이면 이전 숫자 + 연산자도 작게 표시

**키패드 레이아웃 (4x4 + 하단):**
```
[ 7 ] [ 8 ] [ 9 ] [ ⌫ ]
[ 4 ] [ 5 ] [ 6 ] [ C  ]
[ 1 ] [ 2 ] [ 3 ] [ -  ]
[ 0 ] [ 00] [000] [ +  ]
      [ 확인 (전체 너비) ]
```

**연산 로직:**
- +, - 연산만 지원 (여행 지출에는 충분)
- = 없이 + 또는 - 누르면 이전 연산 먼저 수행
- 확인 버튼 누르면 최종 결과를 `onConfirm`으로 전달

### Step 3: 포맷팅
- `Intl.NumberFormat` 사용하여 천 단위 콤마
- 0으로 시작하는 숫자 방지
- 최대 자릿수 제한 (10자리)

### Step 4: 터치 피드백
```ts
const vibrate = () => {
  if (navigator.vibrate) navigator.vibrate(10);
};
```
- 모든 버튼 클릭 시 vibrate 호출
- CSS `touch-action: manipulation` (더블탭 줌 방지)
- active 상태 스타일: 배경색 변경 + scale(0.95) 트랜지션

### Step 5: 스타일링
- Tailwind CSS
- 큰 터치 타겟 (최소 h-12, 이상적으로 h-14)
- 숫자 키: 밝은 배경, 연산 키: 컬러 배경
- 확인 버튼: 강조 색상 (파란색/초록색)
- 다크/라이트 대응은 하지 않음 (밝은 테마 고정)

## 출력 규칙
- `src/components/Calculator.tsx` 단일 파일
- 외부 의존성 없이 React + Tailwind만 사용
- Props 인터페이스를 named export로 제공
