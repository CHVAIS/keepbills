import { describe, expect, it } from 'vitest';
import { DEFAULT_CATEGORIES } from '../../constants/defaultCategories';
import type { Category, Transaction } from '../../types/models';
import { computeAnnualSummary, computeMonthlySummary } from '../analytics';

const categoriesMap = new Map<string, Category>(DEFAULT_CATEGORIES.map((c) => [c.id, c]));

const sampleTransactions: Transaction[] = [
  {
    id: '1',
    type: 'expense',
    amountCents: 3850,
    categoryId: 'exp-food',
    date: '2026-12-02',
    note: '午饭',
    createdAt: 100,
    updatedAt: 100,
  },
  {
    id: '2',
    type: 'expense',
    amountCents: 120000,
    categoryId: 'exp-housing',
    date: '2026-12-01',
    note: '房租',
    createdAt: 90,
    updatedAt: 90,
  },
  {
    id: '3',
    type: 'income',
    amountCents: 1500000,
    categoryId: 'inc-salary',
    date: '2026-12-01',
    note: '工资',
    createdAt: 80,
    updatedAt: 80,
  },
  {
    id: '4',
    type: 'expense',
    amountCents: 50000,
    categoryId: 'exp-shopping',
    date: '2026-05-15',
    note: '夏季衣物',
    createdAt: 50,
    updatedAt: 50,
  },
  {
    id: '5',
    type: 'income',
    amountCents: 200000,
    categoryId: 'inc-bonus',
    date: '2026-01-20',
    note: '年终奖补发',
    createdAt: 40,
    updatedAt: 40,
  },
  {
    id: '6',
    type: 'expense',
    amountCents: 10000,
    categoryId: 'exp-food',
    date: '2025-12-31',
    note: '跨年晚餐',
    createdAt: 10,
    updatedAt: 10,
  },
];

describe('analytics engine', () => {
  it('computes monthly totals, budget remaining, daily allowance, and breakdown', () => {
    const now = new Date(2026, 11, 2, 15, 0, 0); // Dec 2, 2026 (30 days remaining incl today)
    const summary = computeMonthlySummary(
      sampleTransactions,
      categoriesMap,
      '2026-12',
      400000,
      now
    );

    expect(summary.expenseCents).toBe(123850);
    expect(summary.incomeCents).toBe(1500000);
    expect(summary.netCents).toBe(1376150);
    expect(summary.remainingCents).toBe(276150);
    expect(summary.dailyAllowanceCents).toBe(Math.floor(276150 / 30));
    expect(summary.dailyGroups).toHaveLength(2);
    expect(summary.dailyGroups[0].date).toBe('2026-12-02');
    expect(summary.expenseBreakdown[0].categoryId).toBe('exp-housing');
  });

  it('computes over-budget ratio and omits daily allowance when budget exceeded', () => {
    const summary = computeMonthlySummary(sampleTransactions, categoriesMap, '2026-12', 100000);
    expect(summary.remainingCents).toBe(-23850);
    expect(summary.budgetRatio).toBeGreaterThan(1);
    expect(summary.dailyAllowanceCents).toBeNull();
  });

  it('computes annual totals, savings rate, and 12-month series for selected year only', () => {
    const annual = computeAnnualSummary(sampleTransactions, categoriesMap, 2026);

    expect(annual.year).toBe(2026);
    expect(annual.yearExpenseCents).toBe(173850);
    expect(annual.yearIncomeCents).toBe(1700000);
    expect(annual.yearNetCents).toBe(1526150);
    expect(annual.savingsRate).toBeCloseTo(1526150 / 1700000, 5);
    expect(annual.months).toHaveLength(12);

    // Month 1 (Jan): 2000.00 income
    expect(annual.months[0].incomeCents).toBe(200000);
    expect(annual.months[0].expenseCents).toBe(0);

    // Month 5 (May): 500.00 expense
    expect(annual.months[4].expenseCents).toBe(50000);

    // Month 12 (Dec): 1238.50 expense, 15000.00 income
    expect(annual.months[11].expenseCents).toBe(123850);
    expect(annual.months[11].incomeCents).toBe(1500000);

    // Excludes 2025 item
    expect(annual.transactionCount).toBe(5);
    expect(annual.expenseBreakdown[0].categoryId).toBe('exp-housing');
    expect(annual.incomeBreakdown[0].categoryId).toBe('inc-salary');
  });
});
