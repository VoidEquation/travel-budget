import Dexie, { type EntityTable } from 'dexie';

export interface Budget {
  id: string;
  totalAmount: number;
  currency: string;
  pockets: { cash: number; qr: number; card: number };
  customRates?: Record<string, number>; // 1 외화 = X 예산통화
  createdAt: Date;
  updatedAt: Date;
}

export interface Expense {
  id: string;
  amount: number;
  currency?: string;           // 지출 통화 (예: THB)
  convertedAmount?: number;    // 예산 통화로 환산된 금액 (예: KRW)
  pocket: 'cash' | 'qr' | 'card';
  memo?: string;
  location?: { latitude: number; longitude: number; address?: string };
  category?: string;
  createdAt: Date;
}

const db = new Dexie('TravelBudgetDB') as Dexie & {
  budgets: EntityTable<Budget, 'id'>;
  expenses: EntityTable<Expense, 'id'>;
};

db.version(1).stores({
  budgets: 'id, createdAt',
  expenses: 'id, pocket, category, createdAt',
});

db.version(2).stores({
  budgets: 'id, createdAt',
  expenses: 'id, pocket, category, createdAt',
});

export { db };
