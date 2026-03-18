import { useState, useEffect, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db, type Budget } from '../db';
import { CURRENCIES as currencies } from '../currency';
import Calculator from '../components/Calculator';

type PocketKey = 'cash' | 'qr' | 'card';
type CalcTarget = 'total' | PocketKey | 'transfer';

const POCKET_CONFIG: { key: PocketKey; label: string; icon: string }[] = [
  { key: 'cash', label: '현금', icon: '💵' },
  { key: 'qr', label: 'QR', icon: '📱' },
  { key: 'card', label: '카드', icon: '💳' },
];

const fmt = (n: number) => n.toLocaleString('ko-KR');

export default function BudgetSettings() {
  const navigate = useNavigate();

  const existingBudget = useLiveQuery(
    async () => (await db.budgets.orderBy('createdAt').reverse().first()) ?? null,
  );

  const [currency, setCurrency] = useState('KRW');
  const [totalAmount, setTotalAmount] = useState(0);
  const [pockets, setPockets] = useState<Record<PocketKey, number>>({
    cash: 0,
    qr: 0,
    card: 0,
  });

  // Calculator modal state
  const [calcTarget, setCalcTarget] = useState<CalcTarget | null>(null);
  const [calcInitial, setCalcInitial] = useState(0);

  // Transfer state
  const [transferFrom, setTransferFrom] = useState<PocketKey>('cash');
  const [transferTo, setTransferTo] = useState<PocketKey>('card');
  const [transferAmount, setTransferAmount] = useState(0);
  const [showTransfer, setShowTransfer] = useState(false);
  const [transferError, setTransferError] = useState('');

  // Preload existing budget
  useEffect(() => {
    if (existingBudget) {
      setCurrency(existingBudget.currency);
      setTotalAmount(existingBudget.totalAmount);
      setPockets({ ...existingBudget.pockets });
    }
  }, [existingBudget]);

  const isEditMode = !!existingBudget;
  const currencyObj = currencies.find((c) => c.code === currency) ?? currencies[0];
  const pocketSum = pockets.cash + pockets.qr + pockets.card;
  const diff = totalAmount - pocketSum;
  const isBalanced = diff === 0;

  // Open calculator for a target
  const openCalc = useCallback((target: CalcTarget, initial: number) => {
    setCalcTarget(target);
    setCalcInitial(initial);
  }, []);

  // Handle calculator confirm
  const handleCalcConfirm = useCallback(
    (amount: number) => {
      const val = Math.max(0, Math.round(amount));
      if (calcTarget === 'total') {
        setTotalAmount(val);
      } else if (calcTarget === 'transfer') {
        setTransferAmount(val);
        setTransferError('');
      } else if (calcTarget) {
        setPockets((prev) => ({ ...prev, [calcTarget]: val }));
      }
      setCalcTarget(null);
    },
    [calcTarget],
  );

  // Even distribution
  const handleEvenSplit = useCallback(() => {
    if (totalAmount <= 0) return;
    const base = Math.floor(totalAmount / 3);
    const remainder = totalAmount - base * 3;
    setPockets({
      cash: base + remainder,
      qr: base,
      card: base,
    });
  }, [totalAmount]);

  // Execute transfer
  const executeTransfer = useCallback(() => {
    if (transferFrom === transferTo) {
      setTransferError('같은 주머니로 이동할 수 없습니다.');
      return;
    }
    if (transferAmount <= 0) {
      setTransferError('이동 금액을 입력해주세요.');
      return;
    }
    if (transferAmount > pockets[transferFrom]) {
      setTransferError(
        `잔액 부족! ${POCKET_CONFIG.find((p) => p.key === transferFrom)?.label} 잔액: ${currencyObj.symbol}${fmt(pockets[transferFrom])}`,
      );
      return;
    }
    setPockets((prev) => ({
      ...prev,
      [transferFrom]: prev[transferFrom] - transferAmount,
      [transferTo]: prev[transferTo] + transferAmount,
    }));
    setTransferAmount(0);
    setTransferError('');
    setShowTransfer(false);
  }, [transferFrom, transferTo, transferAmount, pockets, currencyObj.symbol]);

  // Save
  const handleSave = async () => {
    if (totalAmount <= 0) return;
    const budget: Budget = {
      id: existingBudget?.id || crypto.randomUUID(),
      totalAmount,
      currency: currencyObj.code,
      pockets: { cash: pockets.cash, qr: pockets.qr, card: pockets.card },
      createdAt: existingBudget?.createdAt || new Date(),
      updatedAt: new Date(),
    };
    await db.budgets.put(budget);
    navigate('/');
  };

  // Loading
  if (existingBudget === undefined) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-pulse text-gray-400">불러오는 중...</div>
      </div>
    );
  }

  return (
    <div className="px-4 py-5 pb-24 space-y-5">
      {/* Header */}
      <h1 className="text-xl font-bold text-gray-800">
        {isEditMode ? '예산 수정' : '예산 설정'}
      </h1>

      {/* 1. Currency Selection */}
      <section className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
        <label className="text-sm font-semibold text-gray-500" htmlFor="currency-select">
          통화 선택
        </label>
        <select
          id="currency-select"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="w-full rounded-xl border border-gray-200 px-4 py-3 text-base text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          {currencies.map((c) => (
            <option key={c.code} value={c.code}>
              {c.symbol} {c.code} — {c.name}
            </option>
          ))}
        </select>
      </section>

      {/* 2. Total Budget */}
      <section className="bg-white rounded-2xl p-4 shadow-sm space-y-2">
        <label className="text-sm font-semibold text-gray-500">총 예산</label>
        <button
          type="button"
          onClick={() => openCalc('total', totalAmount)}
          className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-right text-2xl font-bold text-gray-800 active:bg-gray-100 transition-colors"
        >
          {currencyObj.symbol} {fmt(totalAmount)}
        </button>
        {totalAmount === 0 && (
          <p className="text-xs text-gray-400">탭하여 금액을 입력하세요</p>
        )}
      </section>

      {/* 3. Pocket Distribution */}
      <section className="bg-white rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-500">주머니 분배</span>
          <button
            type="button"
            onClick={handleEvenSplit}
            disabled={totalAmount <= 0}
            className="text-xs px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg font-medium active:bg-blue-100 transition-colors disabled:opacity-40"
          >
            균등 분배
          </button>
        </div>

        <div className="space-y-2">
          {POCKET_CONFIG.map(({ key, label, icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => openCalc(key, pockets[key])}
              className="w-full flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 active:bg-gray-100 transition-colors"
            >
              <span className="text-xl">{icon}</span>
              <span className="text-sm font-medium text-gray-600">{label}</span>
              <span className="ml-auto text-lg font-bold text-gray-800 tabular-nums">
                {currencyObj.symbol} {fmt(pockets[key])}
              </span>
            </button>
          ))}
        </div>

        {/* Sum check */}
        <div
          className={`flex items-center justify-between rounded-xl px-4 py-3 ${
            isBalanced
              ? 'bg-green-50 text-green-700'
              : 'bg-red-50 text-red-600'
          }`}
        >
          <span className="text-sm font-medium">
            합계: {currencyObj.symbol} {fmt(pocketSum)}
          </span>
          {isBalanced ? (
            <span className="text-green-600 font-bold text-lg">&#10003;</span>
          ) : (
            <span className="text-sm font-semibold">
              {diff > 0
                ? `${currencyObj.symbol} ${fmt(diff)} 부족`
                : `${currencyObj.symbol} ${fmt(Math.abs(diff))} 초과`}
            </span>
          )}
        </div>
      </section>

      {/* 4. Pocket Transfer */}
      <section className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
        <button
          type="button"
          onClick={() => setShowTransfer((v) => !v)}
          className="flex items-center gap-2 text-sm font-semibold text-gray-500"
        >
          <span>주머니 간 이동</span>
          <span className="text-xs text-gray-400">{showTransfer ? '▲' : '▼'}</span>
        </button>

        {showTransfer && (
          <div className="space-y-3 pt-1">
            {/* From */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500 w-12 shrink-0">출발</span>
              <div className="flex gap-2 flex-1">
                {POCKET_CONFIG.map(({ key, label, icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setTransferFrom(key);
                      setTransferError('');
                    }}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                      transferFrom === key
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 active:bg-gray-200'
                    }`}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <button
              type="button"
              onClick={() => openCalc('transfer', transferAmount)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-right text-lg font-bold text-gray-800 active:bg-gray-100 transition-colors"
            >
              {currencyObj.symbol} {fmt(transferAmount)}
            </button>

            {/* To */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500 w-12 shrink-0">도착</span>
              <div className="flex gap-2 flex-1">
                {POCKET_CONFIG.map(({ key, label, icon }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setTransferTo(key);
                      setTransferError('');
                    }}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                      transferTo === key
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-100 text-gray-600 active:bg-gray-200'
                    }`}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Error */}
            {transferError && (
              <p className="text-xs text-red-500 font-medium">{transferError}</p>
            )}

            {/* Execute */}
            <button
              type="button"
              onClick={executeTransfer}
              className="w-full py-3 rounded-xl bg-amber-500 text-white font-semibold active:bg-amber-600 transition-colors"
            >
              이동하기
            </button>
          </div>
        )}
      </section>

      {/* 5. Save Button */}
      <button
        type="button"
        onClick={handleSave}
        disabled={totalAmount <= 0}
        className="w-full py-4 rounded-2xl bg-blue-500 text-white text-lg font-bold shadow-md active:bg-blue-600 active:scale-[0.98] transition-all disabled:opacity-40 disabled:active:scale-100"
      >
        {isEditMode ? '수정 완료' : '설정 완료'}
      </button>

      {/* Calculator Modal */}
      {calcTarget !== null && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40">
          <div className="w-full max-w-lg bg-white rounded-t-2xl p-5 pb-8 safe-area-bottom animate-slide-up">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-500">
                {calcTarget === 'total'
                  ? '총 예산 입력'
                  : calcTarget === 'transfer'
                    ? '이동 금액 입력'
                    : `${POCKET_CONFIG.find((p) => p.key === calcTarget)?.label} 금액 입력`}
              </span>
              <button
                type="button"
                onClick={() => setCalcTarget(null)}
                className="text-gray-400 text-xl leading-none px-2"
              >
                ✕
              </button>
            </div>
            <Calculator onConfirm={handleCalcConfirm} initialValue={calcInitial} />
          </div>
        </div>
      )}
    </div>
  );
}
