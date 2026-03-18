import { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '../db';
import {
  CURRENCIES,
  DEFAULT_RATES_TO_KRW,
  getCurrencySymbol,
  getRate,
} from '../currency';

const APP_VERSION = '1.0.0';

export default function Settings() {
  const navigate = useNavigate();

  const budget = useLiveQuery(
    async () => (await db.budgets.orderBy('createdAt').reverse().first()) ?? null,
  );

  const baseCurrency = budget?.currency ?? 'KRW';
  const [editingRates, setEditingRates] = useState(false);
  const [rateInputs, setRateInputs] = useState<Record<string, string>>({});

  // 환율 편집 시작할 때 현재 값으로 초기화
  useEffect(() => {
    if (editingRates && budget) {
      const inputs: Record<string, string> = {};
      for (const c of CURRENCIES) {
        if (c.code === baseCurrency) continue;
        const rate = getRate(c.code, baseCurrency, budget.customRates);
        inputs[c.code] = rate.toFixed(rate < 1 ? 4 : 2);
      }
      setRateInputs(inputs);
    }
  }, [editingRates, budget, baseCurrency]);

  const handleSaveRates = async () => {
    if (!budget) return;
    const customRates: Record<string, number> = {};
    for (const [code, val] of Object.entries(rateInputs)) {
      const num = parseFloat(val);
      if (!isNaN(num) && num > 0) {
        customRates[code] = num;
      }
    }
    await db.budgets.update(budget.id, {
      customRates,
      updatedAt: new Date(),
    });
    setEditingRates(false);
  };

  const handleResetRates = async () => {
    if (!budget) return;
    // 기본 환율로 rateInputs 초기화
    const inputs: Record<string, string> = {};
    for (const c of CURRENCIES) {
      if (c.code === baseCurrency) continue;
      // 기본값 계산: 커스텀 무시
      const codeToKRW = DEFAULT_RATES_TO_KRW[c.code] ?? 1;
      const baseToKRW = DEFAULT_RATES_TO_KRW[baseCurrency] ?? 1;
      const rate = codeToKRW / baseToKRW;
      inputs[c.code] = rate.toFixed(rate < 1 ? 4 : 2);
    }
    setRateInputs(inputs);
  };

  const handleExportData = async () => {
    const budgets = await db.budgets.toArray();
    const expenses = await db.expenses.toArray();
    const json = JSON.stringify({ budgets, expenses }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `travel-budget-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetData = async () => {
    const confirmed = window.confirm(
      '모든 데이터가 삭제됩니다. 정말 초기화하시겠습니까?',
    );
    if (!confirmed) return;
    await db.delete();
    location.reload();
  };

  return (
    <div className="px-4 py-5 pb-24 space-y-4">
      <h1 className="text-xl font-bold text-gray-800">설정</h1>

      {/* 통화 변경 */}
      <section className="bg-white rounded-2xl shadow-sm divide-y divide-gray-100">
        <button
          type="button"
          onClick={() => navigate('/budget')}
          className="w-full flex items-center justify-between px-4 py-4 active:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">💱</span>
            <span className="text-sm font-medium text-gray-800">통화 변경</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-sm text-gray-400">{baseCurrency}</span>
            <ChevronRight />
          </div>
        </button>
      </section>

      {/* 환율 설정 */}
      {budget && (
        <section className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h2 className="text-xs font-semibold text-gray-400 uppercase">
              환율 설정
            </h2>
            {!editingRates ? (
              <button
                type="button"
                onClick={() => setEditingRates(true)}
                className="text-xs text-blue-500 font-medium"
              >
                수정
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleResetRates}
                  className="text-xs text-gray-400 font-medium"
                >
                  기본값
                </button>
                <button
                  type="button"
                  onClick={() => setEditingRates(false)}
                  className="text-xs text-gray-400 font-medium"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleSaveRates}
                  className="text-xs text-blue-500 font-medium"
                >
                  저장
                </button>
              </div>
            )}
          </div>

          <p className="px-4 pb-2 text-xs text-gray-400">
            1 외화 = ? {getCurrencySymbol(baseCurrency)} 기준
          </p>

          <div className="divide-y divide-gray-50">
            {CURRENCIES.filter((c) => c.code !== baseCurrency).map((c) => {
              const currentRate = getRate(c.code, baseCurrency, budget.customRates);
              const isCustom = budget.customRates?.[c.code] != null;

              return (
                <div key={c.code} className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-700 w-10">{c.code}</span>
                    <span className="text-xs text-gray-400">{c.name}</span>
                    {!editingRates && isCustom && (
                      <span className="text-[10px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded">수정됨</span>
                    )}
                  </div>

                  {editingRates ? (
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-gray-400">1{c.symbol} =</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="any"
                        value={rateInputs[c.code] ?? ''}
                        onChange={(e) =>
                          setRateInputs((prev) => ({ ...prev, [c.code]: e.target.value }))
                        }
                        className="w-24 text-right text-sm font-medium text-gray-800 bg-gray-50 rounded-lg px-2 py-1.5 outline-none focus:ring-2 focus:ring-blue-300"
                      />
                      <span className="text-xs text-gray-400">{getCurrencySymbol(baseCurrency)}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-gray-600">
                      1{c.symbol} = {getCurrencySymbol(baseCurrency)}
                      {currentRate < 1
                        ? currentRate.toFixed(4)
                        : currentRate.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 데이터 관리 */}
      <section className="bg-white rounded-2xl shadow-sm divide-y divide-gray-100">
        <h2 className="px-4 pt-4 pb-2 text-xs font-semibold text-gray-400 uppercase">
          데이터 관리
        </h2>

        <button
          type="button"
          onClick={handleExportData}
          className="w-full flex items-center justify-between px-4 py-4 active:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">📤</span>
            <span className="text-sm font-medium text-gray-800">데이터 내보내기 (JSON)</span>
          </div>
          <ChevronRight />
        </button>

        <button
          type="button"
          onClick={handleResetData}
          className="w-full flex items-center justify-between px-4 py-4 active:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-xl">🗑️</span>
            <span className="text-sm font-medium text-red-500">데이터 초기화</span>
          </div>
          <ChevronRight />
        </button>
      </section>

      {/* 앱 정보 */}
      <section className="bg-white rounded-2xl shadow-sm divide-y divide-gray-100">
        <h2 className="px-4 pt-4 pb-2 text-xs font-semibold text-gray-400 uppercase">
          앱 정보
        </h2>

        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="text-xl">📱</span>
            <span className="text-sm font-medium text-gray-800">버전</span>
          </div>
          <span className="text-sm text-gray-400">{APP_VERSION}</span>
        </div>

        <div className="flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="text-xl">💰</span>
            <span className="text-sm font-medium text-gray-800">여행 예산</span>
          </div>
          <span className="text-sm text-gray-400">Travel Budget App</span>
        </div>
      </section>
    </div>
  );
}

function ChevronRight() {
  return (
    <svg
      className="w-4 h-4 text-gray-300"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={2}
      stroke="currentColor"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
    </svg>
  );
}
