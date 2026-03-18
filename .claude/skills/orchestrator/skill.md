---
name: orchestrator
description: "여행 예산 앱 전체 빌드 오케스트레이터. 에이전트 순서대로 호출하여 앱 완성. 트리거: /orchestrator, 앱 빌드, 전체 빌드"
---

# Orchestrator — 여행 예산 앱 빌드 오케스트레이터

전체 여행 예산 관리 앱을 단계별로 빌드하는 오케스트레이터 스킬.

## 에이전트 구성 및 의존성

| Phase | 에이전트 | 스킬 | 의존성 | 병렬 가능 |
|-------|---------|------|--------|----------|
| 1 | setup | `/setup` | 없음 | - |
| 2 | calculator | `/calculator` | Phase 1 완료 | Phase 2-3 병렬 |
| 2 | dashboard | `/dashboard` | Phase 1 완료 | Phase 2-3 병렬 |
| 2 | history | `/history` | Phase 1 완료 | Phase 2-3 병렬 |
| 3 | expense-input | `/expense-input` | Phase 1, calculator 완료 | Phase 2-3 병렬 |
| 3 | budget-settings | `/budget-settings` | Phase 1, calculator 완료 | Phase 2-3 병렬 |
| 4 | integration | `/integration` | 모든 Phase 완료 | - |

## 실행 워크플로우

### Phase 1: 프로젝트 초기 설정 (순차)
1. `setup` 에이전트로 프로젝트 뼈대 생성
2. `npm run dev`로 실행 확인
3. 확인 후 Phase 2로 진행

### Phase 2: 핵심 컴포넌트 (병렬 가능)
동시 실행 가능한 에이전트:
- `calculator` — 계산기 UI 컴포넌트
- `dashboard` — 대시보드 화면
- `history` — 내역 화면

### Phase 3: 계산기 의존 화면 (Phase 2의 calculator 완료 후)
- `expense-input` — 지출 입력 화면
- `budget-settings` — 예산 설정 화면

### Phase 4: 통합 및 배포 (순차)
1. `integration` 에이전트로 전체 통합
2. 빌드 확인
3. 배포 설정
4. 설치 가이드 작성

## 에이전트 간 데이터 흐름

```
setup (DB 스키마, 라우팅, 레이아웃)
  ↓ src/db.ts, src/components/Layout.tsx, src/App.tsx
  ├→ calculator → src/components/Calculator.tsx
  │    ↓
  │    ├→ expense-input → src/pages/ExpenseInput.tsx
  │    └→ budget-settings → src/pages/BudgetSettings.tsx
  ├→ dashboard → src/pages/Dashboard.tsx
  └→ history → src/pages/History.tsx

모든 페이지 완성 후:
  integration → 통합 확인, Settings 페이지, 배포
```

## 사용법
이 오케스트레이터를 호출하면 위 Phase 순서대로 에이전트를 실행합니다.
각 Phase 완료 시 결과를 확인하고 다음 Phase로 진행합니다.

## 참고
- 기획 문서: `tasks/planning.md`
- 각 에이전트 정의: `.claude/agents/`
- 각 스킬 상세: `.claude/skills/*/skill.md`
