export type TransactionType = 'expense' | 'income';

export type ThemePreference = 'system' | 'light' | 'dark';

export type CategoryIconKey =
  | 'utensils'
  | 'car'
  | 'shopping-bag'
  | 'home'
  | 'package'
  | 'gamepad-2'
  | 'heart-pulse'
  | 'smartphone'
  | 'gift'
  | 'sparkles'
  | 'briefcase'
  | 'award'
  | 'trending-up'
  | 'coins'
  | 'coffee'
  | 'book-open'
  | 'plane'
  | 'zap';

export type CategoryColorKey =
  | 'orange'
  | 'blue'
  | 'pink'
  | 'indigo'
  | 'teal'
  | 'purple'
  | 'rose'
  | 'cyan'
  | 'amber'
  | 'slate'
  | 'emerald'
  | 'violet';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  order: number;
  archived?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amountCents: number;
  categoryId: string;
  date: string; // Local YYYY-MM-DD
  note: string;
  createdAt: number;
  updatedAt: number;
}

export interface AppSettings {
  monthlyBudgetCents: number; // 0 means unset
  theme: ThemePreference;
  autoOpenKeypad: boolean;
  hideAmounts: boolean;
  lastBackupAt: number | null;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  amountCents: number;
  percentage: number; // 0-100
  count: number;
  archived: boolean;
}

export interface DailyTransactionGroup {
  date: string;
  expenseCents: number;
  incomeCents: number;
  items: Transaction[];
}

export interface MonthlySummary {
  yearMonth: string;
  expenseCents: number;
  incomeCents: number;
  netCents: number;
  budgetCents: number;
  remainingCents: number;
  budgetRatio: number; // expense / budget, 0 if budget unset
  dailyAllowanceCents: number | null;
  expenseBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  dailyGroups: DailyTransactionGroup[];
  transactionCount: number;
}

export interface AnnualMonthPoint {
  month: number; // 1..12
  yearMonth: string; // YYYY-MM
  expenseCents: number;
  incomeCents: number;
  netCents: number;
  count: number;
}

export interface AnnualSummary {
  year: number;
  yearExpenseCents: number;
  yearIncomeCents: number;
  yearNetCents: number;
  savingsRate: number | null; // null if yearIncomeCents <= 0
  months: AnnualMonthPoint[];
  expenseBreakdown: CategoryBreakdownItem[];
  incomeBreakdown: CategoryBreakdownItem[];
  transactionCount: number;
}

export interface KeepBillsBackupPayload {
  app: 'KeepBills';
  version: 1;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}
