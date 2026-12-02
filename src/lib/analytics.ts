import type {
  AnnualMonthPoint,
  AnnualSummary,
  Category,
  CategoryBreakdownItem,
  DailyTransactionGroup,
  MonthlySummary,
  Transaction,
  TransactionType,
} from '../types/models';
import { getDaysInMonth, getLocalTodayStr, getLocalYearMonthStr } from './money';

function buildCategoryBreakdown(
  items: Transaction[],
  type: TransactionType,
  categoriesMap: Map<string, Category>,
  totalCents: number
): CategoryBreakdownItem[] {
  const grouped = new Map<string, { amountCents: number; count: number }>();

  for (const tx of items) {
    if (tx.type !== type) continue;
    const prev = grouped.get(tx.categoryId);
    if (prev) {
      prev.amountCents += tx.amountCents;
      prev.count += 1;
    } else {
      grouped.set(tx.categoryId, { amountCents: tx.amountCents, count: 1 });
    }
  }

  const result: CategoryBreakdownItem[] = [];
  for (const [categoryId, agg] of grouped.entries()) {
    const cat = categoriesMap.get(categoryId);
    result.push({
      categoryId,
      name: cat?.name ?? '已删除分类',
      icon: cat?.icon ?? 'sparkles',
      color: cat?.color ?? 'slate',
      amountCents: agg.amountCents,
      percentage: totalCents > 0 ? Math.round((agg.amountCents / totalCents) * 1000) / 10 : 0,
      count: agg.count,
      archived: Boolean(cat?.archived),
    });
  }

  result.sort((a, b) => b.amountCents - a.amountCents || b.count - a.count);
  return result;
}

export function groupTransactionsByDay(items: Transaction[]): DailyTransactionGroup[] {
  const byDate = new Map<string, DailyTransactionGroup>();

  const sorted = [...items].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });

  for (const tx of sorted) {
    let group = byDate.get(tx.date);
    if (!group) {
      group = {
        date: tx.date,
        expenseCents: 0,
        incomeCents: 0,
        items: [],
      };
      byDate.set(tx.date, group);
    }
    if (tx.type === 'expense') {
      group.expenseCents += tx.amountCents;
    } else {
      group.incomeCents += tx.amountCents;
    }
    group.items.push(tx);
  }

  return Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
}

export function computeMonthlySummary(
  transactions: Transaction[],
  categoriesMap: Map<string, Category>,
  yearMonth: string,
  budgetCents: number,
  now: Date = new Date()
): MonthlySummary {
  const monthItems = transactions.filter((tx) => tx.date.startsWith(`${yearMonth}-`));

  let expenseCents = 0;
  let incomeCents = 0;

  for (const tx of monthItems) {
    if (tx.type === 'expense') {
      expenseCents += tx.amountCents;
    } else {
      incomeCents += tx.amountCents;
    }
  }

  const netCents = incomeCents - expenseCents;
  const safeBudget = Math.max(0, Math.round(budgetCents));
  const remainingCents = safeBudget > 0 ? safeBudget - expenseCents : 0;
  const budgetRatio = safeBudget > 0 ? expenseCents / safeBudget : 0;

  let dailyAllowanceCents: number | null = null;
  if (safeBudget > 0 && remainingCents > 0 && yearMonth === getLocalYearMonthStr(now)) {
    const todayStr = getLocalTodayStr(now);
    const todayDay = Number(todayStr.slice(8, 10));
    const totalDays = getDaysInMonth(now.getFullYear(), now.getMonth() + 1);
    const remainingDays = Math.max(1, totalDays - todayDay + 1);
    dailyAllowanceCents = Math.floor(remainingCents / remainingDays);
  }

  return {
    yearMonth,
    expenseCents,
    incomeCents,
    netCents,
    budgetCents: safeBudget,
    remainingCents,
    budgetRatio,
    dailyAllowanceCents,
    expenseBreakdown: buildCategoryBreakdown(monthItems, 'expense', categoriesMap, expenseCents),
    incomeBreakdown: buildCategoryBreakdown(monthItems, 'income', categoriesMap, incomeCents),
    dailyGroups: groupTransactionsByDay(monthItems),
    transactionCount: monthItems.length,
  };
}

export function computeAnnualSummary(
  transactions: Transaction[],
  categoriesMap: Map<string, Category>,
  year: number
): AnnualSummary {
  const yearPrefix = `${year}-`;
  const yearItems = transactions.filter((tx) => tx.date.startsWith(yearPrefix));

  const months: AnnualMonthPoint[] = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1;
    return {
      month,
      yearMonth: `${year}-${String(month).padStart(2, '0')}`,
      expenseCents: 0,
      incomeCents: 0,
      netCents: 0,
      count: 0,
    };
  });

  let yearExpenseCents = 0;
  let yearIncomeCents = 0;

  for (const tx of yearItems) {
    const monthNum = Number.parseInt(tx.date.slice(5, 7), 10);
    if (monthNum < 1 || monthNum > 12) continue;
    const bucket = months[monthNum - 1];
    bucket.count += 1;
    if (tx.type === 'expense') {
      bucket.expenseCents += tx.amountCents;
      yearExpenseCents += tx.amountCents;
    } else {
      bucket.incomeCents += tx.amountCents;
      yearIncomeCents += tx.amountCents;
    }
    bucket.netCents = bucket.incomeCents - bucket.expenseCents;
  }

  const yearNetCents = yearIncomeCents - yearExpenseCents;
  const savingsRate = yearIncomeCents > 0 ? yearNetCents / yearIncomeCents : null;

  return {
    year,
    yearExpenseCents,
    yearIncomeCents,
    yearNetCents,
    savingsRate,
    months,
    expenseBreakdown: buildCategoryBreakdown(yearItems, 'expense', categoriesMap, yearExpenseCents),
    incomeBreakdown: buildCategoryBreakdown(yearItems, 'income', categoriesMap, yearIncomeCents),
    transactionCount: yearItems.length,
  };
}
