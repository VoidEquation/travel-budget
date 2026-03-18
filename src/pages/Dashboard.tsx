import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db, type Expense } from '../db';
import { formatMoney } from '../currency';

const CATEGORY_ICONS: Record<string, string> = {
  food: '🍔',
  transport: '🚕',
  shopping: '🛍️',
  lodging: '🏨',
  activity: '🎡',
  cafe: '☕',
  other: '📦',
};

const POCKET_CONFIG = [
  { key: 'cash' as const, label: '현금', icon: '💵' },
  { key: 'qr' as const, label: 'QR', icon: '📱' },
  { key: 'card' as const, label: '카드', icon: '💳' },
];

function formatCurrency(amount: number, currency: string): string {
  return `${currency} ${amount.toLocaleString()}`;
}

/** 예산 통화 기준 금액 반환 */
function getBaseAmount(exp: Expense): number {
  return exp.convertedAmount ?? exp.amount;
}

function relativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  if (days < 7) return `${days}일 전`;
  return new Date(date).toLocaleDateString('ko-KR');
}

function getProgressColor(percent: number): string {
  if (percent >= 80) return 'bg-red-500';
  if (percent >= 50) return 'bg-yellow-500';
  return 'bg-green-500';
}

function PocketCard({
  icon,
  label,
  budget,
  spent,
  currency,
}: {
  icon: string;
  label: string;
  budget: number;
  spent: number;
  currency: string;
}) {
  const remaining = budget - spent;
  const percent = budget > 0 ? Math.min((spent / budget) * 100, 100) : 0;
  const overBudget = spent > budget;

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">{icon}</span>
        <span className="font-semibold text-gray-800">{label}</span>
      </div>

      <div className="space-y-1 text-sm mb-3">
        <div className="flex justify-between">
          <span className="text-gray-500">예산</span>
          <span className="text-gray-700">{formatCurrency(budget, currency)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">지출</span>
          <span className="text-gray-700">{formatCurrency(spent, currency)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">잔액</span>
          <span className={`font-semibold ${remaining < 0 ? 'text-red-500' : 'text-gray-800'}`}>
            {formatCurrency(remaining, currency)}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-200 rounded-full h-2.5">
        <div
          className={`h-2.5 rounded-full transition-all ${getProgressColor(budget > 0 ? (spent / budget) * 100 : 0)}`}
          style={{ width: `${percent}%` }}
        />
      </div>
      {overBudget && (
        <p className="text-xs text-red-500 mt-1 font-medium">⚠️ 예산 초과!</p>
      )}
    </div>
  );
}

function RecentExpenseItem({
  expense,
  baseCurrency,
}: {
  expense: Expense;
  baseCurrency: string;
}) {
  const navigate = useNavigate();
  const categoryIcon = CATEGORY_ICONS[expense.category ?? 'other'] ?? CATEGORY_ICONS.other;
  const expCurrency = expense.currency ?? baseCurrency;
  const isDifferentCurrency = expCurrency !== baseCurrency;

  return (
    <button
      type="button"
      onClick={() => navigate('/history')}
      className="flex items-center gap-3 w-full py-3 px-1 text-left hover:bg-gray-50 rounded-lg transition-colors"
    >
      <span className="text-2xl shrink-0">{categoryIcon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-800 truncate">
          {expense.memo || '메모 없음'}
        </p>
        <p className="text-xs text-gray-400">{relativeTime(expense.createdAt)}</p>
      </div>
      <div className="text-right shrink-0">
        {isDifferentCurrency && (
          <p className="text-xs text-gray-400">
            {formatMoney(expense.amount, expCurrency)}
          </p>
        )}
        <p className="text-sm font-semibold text-gray-700">
          -{formatMoney(getBaseAmount(expense), baseCurrency)}
        </p>
      </div>
    </button>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  const budget = useLiveQuery(
    async () => (await db.budgets.orderBy('createdAt').reverse().first()) ?? null,
  );

  const expenses = useLiveQuery(() => db.expenses.toArray());

  const recentExpenses = useLiveQuery(
    () => db.expenses.orderBy('createdAt').reverse().limit(5).toArray(),
  );

  // Loading state
  if (budget === undefined || expenses === undefined || recentExpenses === undefined) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-pulse text-gray-400">불러오는 중...</div>
      </div>
    );
  }

  // No budget set
  if (!budget) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-6 text-center gap-4">
        <span className="text-6xl">💰</span>
        <h2 className="text-xl font-semibold text-gray-700">예산을 설정해주세요</h2>
        <p className="text-sm text-gray-400">여행 예산을 먼저 설정하면 지출을 관리할 수 있어요.</p>
        <button
          type="button"
          onClick={() => navigate('/budget')}
          className="mt-2 px-6 py-3 bg-blue-500 text-white rounded-xl font-semibold shadow-md hover:bg-blue-600 active:scale-95 transition-all"
        >
          예산 설정하기
        </button>
      </div>
    );
  }

  const currency = budget.currency;
  const totalBudget = budget.totalAmount;

  // Calculate spent per pocket (예산 통화 기준)
  const spentByPocket: Record<string, number> = { cash: 0, qr: 0, card: 0 };
  for (const exp of expenses) {
    spentByPocket[exp.pocket] = (spentByPocket[exp.pocket] ?? 0) + getBaseAmount(exp);
  }
  const totalSpent = expenses.reduce((sum, e) => sum + getBaseAmount(e), 0);
  const remaining = totalBudget - totalSpent;

  return (
    <div className="px-4 py-5 pb-24 space-y-6">
      {/* Summary */}
      <section className="bg-white rounded-2xl p-5 shadow-sm">
        <div className="grid grid-cols-3 text-center divide-x divide-gray-100">
          <div>
            <p className="text-xs text-gray-400 mb-1">총 예산</p>
            <p className="text-xs text-gray-400">{currency}</p>
            <p className="text-base font-bold text-gray-800">{totalBudget.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1">총 지출</p>
            <p className="text-xs text-gray-400">{currency}</p>
            <p className="text-base font-bold text-gray-800">{totalSpent.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 mb-1">남은 금액</p>
            <p className="text-xs text-gray-400">{currency}</p>
            <p className={`text-base font-bold ${remaining < 0 ? 'text-red-500' : 'text-blue-500'}`}>{remaining.toLocaleString()}</p>
          </div>
        </div>
      </section>

      {/* Pocket Cards */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-500 px-1">주머니별 현황</h3>
        <div className="grid gap-3">
          {POCKET_CONFIG.map(({ key, label, icon }) => (
            <PocketCard
              key={key}
              icon={icon}
              label={label}
              budget={budget.pockets[key]}
              spent={spentByPocket[key] ?? 0}
              currency={currency}
            />
          ))}
        </div>
      </section>

      {/* Recent Expenses */}
      <section>
        <h3 className="text-sm font-semibold text-gray-500 px-1 mb-2">최근 지출</h3>
        {recentExpenses.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
            <span className="text-4xl block mb-3">🧾</span>
            <p className="text-sm text-gray-400">아직 지출이 없어요</p>
            <p className="text-xs text-gray-300 mt-1">아래 + 버튼으로 지출을 기록해보세요</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl px-4 py-1 shadow-sm divide-y divide-gray-50">
            {recentExpenses.map((expense) => (
              <RecentExpenseItem
                key={expense.id}
                expense={expense}
                baseCurrency={currency}
              />
            ))}
          </div>
        )}
      </section>

      {/* FAB */}
      <button
        type="button"
        onClick={() => navigate('/add')}
        className="fixed right-5 bottom-20 mb-[env(safe-area-inset-bottom)] w-14 h-14 bg-blue-500 text-white rounded-full shadow-lg flex items-center justify-center text-3xl font-light hover:bg-blue-600 active:scale-90 transition-all z-50"
        aria-label="지출 추가"
      >
        +
      </button>
    </div>
  );
}
