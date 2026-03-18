import { useState, useRef, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db, type Expense, type Budget } from '../db';
import { formatMoney, convertCurrency } from '../currency';
import Calculator from '../components/Calculator';

type PocketFilter = 'all' | 'cash' | 'qr' | 'card';
type PocketKey = 'cash' | 'qr' | 'card';

const CATEGORY_ICONS: Record<string, string> = {
  food: '🍽',
  transport: '🚕',
  lodging: '🏨',
  shopping: '🛍',
  tourism: '🎫',
  etc: '📦',
};

const CATEGORIES = [
  { key: 'food', label: '식비', icon: '🍽' },
  { key: 'transport', label: '교통', icon: '🚕' },
  { key: 'lodging', label: '숙소', icon: '🏨' },
  { key: 'shopping', label: '쇼핑', icon: '🛍' },
  { key: 'tourism', label: '관광', icon: '🎫' },
  { key: 'etc', label: '기타', icon: '📦' },
];

const POCKETS: { key: PocketKey; label: string; icon: string }[] = [
  { key: 'cash', label: '현금', icon: '💵' },
  { key: 'qr', label: 'QR', icon: '📱' },
  { key: 'card', label: '카드', icon: '💳' },
];

const POCKET_LABELS: Record<string, string> = {
  all: '전체',
  cash: '현금',
  qr: 'QR',
  card: '카드',
};

function formatDate(date: Date): string {
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const day = days[date.getDay()];
  return `${y}년 ${m}월 ${d}일 (${day})`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function groupByDate(expenses: Expense[]): [string, Expense[]][] {
  const map = new Map<string, Expense[]>();
  for (const exp of expenses) {
    const key = formatDate(new Date(exp.createdAt));
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(exp);
  }
  return Array.from(map.entries());
}

function openMap(lat: number, lng: number) {
  window.open(`https://maps.apple.com/?q=${lat},${lng}`, '_blank');
}

// --- Edit Modal ---

function EditModal({
  expense,
  baseCurrency,
  customRates,
  onSave,
  onDelete,
  onClose,
}: {
  expense: Expense;
  baseCurrency: string;
  customRates?: Record<string, number>;
  onSave: (id: string, changes: Partial<Expense>) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const expCurrency = expense.currency ?? baseCurrency;
  const [pocket, setPocket] = useState<PocketKey>(expense.pocket);
  const [category, setCategory] = useState<string | null>(expense.category ?? null);
  const [memo, setMemo] = useState(expense.memo ?? '');
  const [showCalc, setShowCalc] = useState(false);
  const [amount, setAmount] = useState(expense.amount);

  const handleCalcConfirm = (val: number) => {
    if (val > 0) setAmount(val);
    setShowCalc(false);
  };

  const handleSave = () => {
    const isDiffCurrency = expCurrency !== baseCurrency;
    const converted = isDiffCurrency
      ? convertCurrency(amount, expCurrency, baseCurrency, customRates)
      : undefined;

    onSave(expense.id, {
      amount,
      convertedAmount: converted,
      pocket,
      category: category || undefined,
      memo: memo || undefined,
    });
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm('이 지출 내역을 삭제하시겠습니까?')) {
      onDelete(expense.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-white rounded-t-2xl p-5 pb-8 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">지출 수정</h3>
          <button onClick={onClose} className="text-gray-400 text-xl px-2">✕</button>
        </div>

        {/* 금액 */}
        {showCalc ? (
          <div className="mb-4">
            <Calculator onConfirm={handleCalcConfirm} initialValue={amount} />
          </div>
        ) : (
          <button
            onClick={() => setShowCalc(true)}
            className="w-full rounded-xl bg-gray-50 px-4 py-4 mb-4 text-right active:bg-gray-100 transition-colors"
          >
            <p className="text-xs text-gray-400 text-left mb-1">금액 (탭하여 수정)</p>
            <p className="text-2xl font-bold text-gray-900">
              {formatMoney(amount, expCurrency)}
            </p>
            {expCurrency !== baseCurrency && (
              <p className="text-sm text-blue-400 mt-0.5">
                ≈ {formatMoney(convertCurrency(amount, expCurrency, baseCurrency, customRates), baseCurrency)}
              </p>
            )}
          </button>
        )}

        {/* 주머니 */}
        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-1.5">주머니</p>
          <div className="flex rounded-xl bg-gray-100 p-1">
            {POCKETS.map((p) => (
              <button
                key={p.key}
                onClick={() => setPocket(p.key)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                  pocket === p.key
                    ? 'bg-white shadow text-gray-900'
                    : 'text-gray-500'
                }`}
              >
                {p.icon} {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* 카테고리 */}
        <div className="mb-3">
          <p className="text-xs text-gray-400 mb-1.5">카테고리</p>
          <div className="grid grid-cols-3 gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                onClick={() => setCategory(category === c.key ? null : c.key)}
                className={`flex flex-col items-center py-2 rounded-xl text-sm transition-all ${
                  category === c.key
                    ? 'bg-blue-50 ring-2 ring-blue-400 text-blue-700 font-semibold'
                    : 'bg-gray-50 text-gray-600'
                }`}
              >
                <span className="text-lg">{c.icon}</span>
                <span className="text-xs mt-0.5">{c.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 메모 */}
        <div className="mb-5">
          <p className="text-xs text-gray-400 mb-1.5">메모</p>
          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="메모 (선택)"
            className="w-full rounded-xl bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 outline-none focus:ring-2 focus:ring-blue-300"
          />
        </div>

        {/* 버튼 */}
        <div className="flex gap-3">
          <button
            onClick={handleDelete}
            className="flex-1 py-3 rounded-xl bg-red-50 text-red-500 font-semibold active:bg-red-100 transition-colors"
          >
            삭제
          </button>
          <button
            onClick={handleSave}
            className="flex-[2] py-3 rounded-xl bg-blue-500 text-white font-semibold active:bg-blue-600 transition-colors"
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Swipeable Item ---

function SwipeableItem({
  expense,
  baseCurrency,
  onTap,
  onDelete,
}: {
  expense: Expense;
  baseCurrency: string;
  onTap: (expense: Expense) => void;
  onDelete: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef(0);
  const currentXRef = useRef(0);
  const swipingRef = useRef(false);
  const [offset, setOffset] = useState(0);
  const DELETE_THRESHOLD = 80;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    startXRef.current = e.touches[0].clientX;
    currentXRef.current = 0;
    swipingRef.current = false;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const diff = startXRef.current - e.touches[0].clientX;
    if (diff > 10) swipingRef.current = true;
    const clamped = Math.max(0, Math.min(diff, 120));
    currentXRef.current = clamped;
    setOffset(clamped);
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (currentXRef.current >= DELETE_THRESHOLD) {
      setOffset(DELETE_THRESHOLD);
    } else {
      // 스와이프 없이 탭한 경우 → 편집 모달 열기
      if (!swipingRef.current) {
        onTap(expense);
      }
      setOffset(0);
    }
  }, [expense, onTap]);

  const handleDeleteClick = () => {
    if (window.confirm('이 지출 내역을 삭제하시겠습니까?')) {
      onDelete(expense.id);
    } else {
      setOffset(0);
    }
  };

  // 데스크톱 클릭 지원
  const handleClick = () => {
    if (!swipingRef.current) {
      onTap(expense);
    }
  };

  const icon = CATEGORY_ICONS[expense.category || 'etc'] || '📦';
  const time = formatTime(new Date(expense.createdAt));

  return (
    <div className="relative overflow-hidden">
      {/* Delete background */}
      <div
        className="absolute inset-y-0 right-0 flex items-center justify-center bg-red-500 text-white font-semibold text-sm"
        style={{ width: `${Math.max(offset, 0)}px` }}
      >
        {offset >= DELETE_THRESHOLD && (
          <button
            onClick={handleDeleteClick}
            className="w-full h-full flex items-center justify-center px-3"
          >
            삭제
          </button>
        )}
      </div>

      {/* Content */}
      <div
        ref={containerRef}
        className="relative bg-white flex items-center px-4 py-3 gap-3 transition-transform cursor-pointer active:bg-gray-50"
        style={{ transform: `translateX(-${offset}px)` }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onClick={handleClick}
      >
        {/* Category icon */}
        <span className="text-2xl shrink-0 w-9 text-center">{icon}</span>

        {/* Amount + memo */}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-900">
            {formatMoney(expense.convertedAmount ?? expense.amount, baseCurrency)}
          </p>
          {expense.currency && expense.currency !== baseCurrency && (
            <p className="text-xs text-blue-400">
              {formatMoney(expense.amount, expense.currency)}
            </p>
          )}
          {expense.memo && (
            <p className="text-sm text-gray-400 truncate">{expense.memo}</p>
          )}
        </div>

        {/* Time + location */}
        <div className="shrink-0 text-right">
          <span className="text-sm text-gray-400">{time}</span>
          {expense.location && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                openMap(expense.location!.latitude, expense.location!.longitude);
              }}
              className="flex items-center gap-0.5 text-xs text-blue-400 mt-0.5 ml-auto"
              aria-label="지도에서 보기"
            >
              <span>📍</span>
              {expense.location.address && (
                <span className="max-w-20 truncate">{expense.location.address}</span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// --- Main Component ---

export default function History() {
  const [filter, setFilter] = useState<PocketFilter>('all');
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const navigate = useNavigate();

  const budget = useLiveQuery(
    async () => (await db.budgets.toCollection().last()) ?? null,
  ) as Budget | null | undefined;

  const expenses = useLiveQuery(
    () => {
      if (filter === 'all') {
        return db.expenses.orderBy('createdAt').reverse().toArray();
      }
      return db.expenses
        .where('pocket')
        .equals(filter)
        .sortBy('createdAt')
        .then((arr) => arr.reverse());
    },
    [filter],
  ) as Expense[] | undefined;

  const baseCurrency = budget?.currency ?? 'KRW';
  const getBase = (e: Expense) => e.convertedAmount ?? e.amount;
  const totalBudget =
    filter === 'all'
      ? (budget?.totalAmount ?? 0)
      : (budget?.pockets[filter as PocketKey] ?? 0);
  const totalSpent = (expenses ?? []).reduce((sum, e) => sum + getBase(e), 0);
  const remaining = totalBudget - totalSpent;
  const progress = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  const grouped = groupByDate(expenses ?? []);

  const handleDelete = async (id: string) => {
    await db.expenses.delete(id);
  };

  const handleSave = async (id: string, changes: Partial<Expense>) => {
    await db.expenses.update(id, changes);
  };

  // --- Empty state ---
  if (expenses && expenses.length === 0) {
    return (
      <div className="flex flex-col h-full">
        <Tabs filter={filter} setFilter={setFilter} />
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-4">
          <span className="text-6xl">🧾</span>
          <p className="text-gray-400 text-lg">아직 지출 내역이 없어요</p>
          <button
            onClick={() => navigate('/add')}
            className="bg-blue-500 text-white px-6 py-2.5 rounded-xl font-semibold text-sm"
          >
            지출 추가하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <Tabs filter={filter} setFilter={setFilter} />

      {/* Summary bar */}
      <div className="bg-white mx-4 mt-3 rounded-xl p-4 shadow-sm">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-500">예산</span>
          <span className="font-semibold text-gray-700">{formatMoney(totalBudget, baseCurrency)}</span>
        </div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-500">지출</span>
          <span className="font-semibold text-red-500">{formatMoney(totalSpent, baseCurrency)}</span>
        </div>
        <div className="flex justify-between text-sm mb-3">
          <span className="text-gray-500">잔액</span>
          <span className={`font-semibold ${remaining >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {formatMoney(remaining, baseCurrency)}
          </span>
        </div>
        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              progress > 90 ? 'bg-red-500' : progress > 70 ? 'bg-yellow-400' : 'bg-blue-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Expense list by date */}
      <div className="flex-1 overflow-y-auto mt-3 pb-4">
        {grouped.map(([dateLabel, items]) => {
          const subtotal = items.reduce((sum, e) => sum + getBase(e), 0);
          return (
            <div key={dateLabel} className="mb-2">
              <div className="flex justify-between items-center px-4 py-2">
                <span className="text-sm font-semibold text-gray-600">{dateLabel}</span>
                <span className="text-xs text-gray-400">{formatMoney(subtotal, baseCurrency)}</span>
              </div>
              <div className="bg-white divide-y divide-gray-50">
                {items.map((expense) => (
                  <SwipeableItem
                    key={expense.id}
                    expense={expense}
                    baseCurrency={baseCurrency}
                    onTap={setEditingExpense}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Modal */}
      {editingExpense && (
        <EditModal
          expense={editingExpense}
          baseCurrency={baseCurrency}
          customRates={budget?.customRates}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </div>
  );
}

// --- Tab Component ---

function Tabs({
  filter,
  setFilter,
}: {
  filter: PocketFilter;
  setFilter: (f: PocketFilter) => void;
}) {
  const tabs: PocketFilter[] = ['all', 'cash', 'qr', 'card'];

  return (
    <div className="flex bg-white border-b border-gray-100 px-2 shrink-0">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => setFilter(tab)}
          className={`flex-1 py-2.5 text-sm font-medium text-center transition-colors relative ${
            filter === tab ? 'text-blue-500' : 'text-gray-400'
          }`}
        >
          {POCKET_LABELS[tab]}
          {filter === tab && (
            <span className="absolute bottom-0 left-1/4 right-1/4 h-0.5 bg-blue-500 rounded-full" />
          )}
        </button>
      ))}
    </div>
  );
}
