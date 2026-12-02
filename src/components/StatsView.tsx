import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { formatCents, formatYearMonthChinese, shiftYearMonth } from '../lib/money';
import type {
  AnnualSummary,
  CategoryBreakdownItem,
  MonthlySummary,
  TransactionType,
} from '../types/models';
import { CategoryIcon, getCategoryColorStyle } from './CategoryIcon';

interface StatsViewProps {
  yearMonth: string;
  onChangeYearMonth: (next: string) => void;
  selectedYear: number;
  onChangeYear: (year: number) => void;
  monthlySummary: MonthlySummary;
  annualSummary: AnnualSummary;
  hideAmounts: boolean;
  onJumpToMonthLedger: (yearMonth: string) => void;
}

type StatsPeriod = 'month' | 'year';

export function StatsView({
  yearMonth,
  onChangeYearMonth,
  selectedYear,
  onChangeYear,
  monthlySummary,
  annualSummary,
  hideAmounts,
  onJumpToMonthLedger,
}: StatsViewProps) {
  const [period, setPeriod] = useState<StatsPeriod>('year');
  const [rankType, setRankType] = useState<TransactionType>('expense');

  const breakdown: CategoryBreakdownItem[] =
    period === 'month'
      ? rankType === 'expense'
        ? monthlySummary.expenseBreakdown
        : monthlySummary.incomeBreakdown
      : rankType === 'expense'
        ? annualSummary.expenseBreakdown
        : annualSummary.incomeBreakdown;

  const maxMonthlyBarCents = Math.max(
    1,
    ...annualSummary.months.map((m) => Math.max(m.expenseCents, m.incomeCents))
  );

  const activeTotalExpense =
    period === 'month' ? monthlySummary.expenseCents : annualSummary.yearExpenseCents;
  const activeTotalIncome =
    period === 'month' ? monthlySummary.incomeCents : annualSummary.yearIncomeCents;
  const activeNet = period === 'month' ? monthlySummary.netCents : annualSummary.yearNetCents;

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col gap-4 px-4 pb-28 kb-safe-top">
      {/* Period switcher & Date navigator */}
      <header className="flex flex-col gap-3 pt-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-[22px] font-bold tracking-tight">收支统计</h1>

          <div
            role="tablist"
            aria-label="统计维度"
            className="kb-glass inline-flex rounded-full p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={period === 'month'}
              onClick={() => setPeriod('month')}
              className={`kb-transition rounded-full px-4 py-1 text-[15px] font-medium ${
                period === 'month'
                  ? 'bg-[var(--kb-accent)] text-white shadow-sm'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              按月
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === 'year'}
              onClick={() => setPeriod('year')}
              className={`kb-transition rounded-full px-4 py-1 text-[15px] font-medium ${
                period === 'year'
                  ? 'bg-[var(--kb-accent)] text-white shadow-sm'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              按年
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between">
          {period === 'month' ? (
            <div className="kb-glass flex items-center gap-1 rounded-full px-1.5 py-1">
              <button
                type="button"
                onClick={() => onChangeYearMonth(shiftYearMonth(yearMonth, -1))}
                aria-label="上个月"
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2 text-[15px] font-semibold tabular-nums">
                {formatYearMonthChinese(yearMonth)}
              </span>
              <button
                type="button"
                onClick={() => onChangeYearMonth(shiftYearMonth(yearMonth, 1))}
                aria-label="下个月"
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="kb-glass flex items-center gap-1 rounded-full px-1.5 py-1">
              <button
                type="button"
                onClick={() => onChangeYear(selectedYear - 1)}
                aria-label="上一年"
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="px-2.5 text-[15px] font-semibold tabular-nums">
                {selectedYear}全年
              </span>
              <button
                type="button"
                onClick={() => onChangeYear(selectedYear + 1)}
                aria-label="下一年"
                className="flex h-8 w-8 items-center justify-center rounded-full"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}

          <span className="text-[13px] text-[var(--kb-text-muted)] tabular-nums">
            共 {period === 'month' ? monthlySummary.transactionCount : annualSummary.transactionCount} 笔
          </span>
        </div>
      </header>

      {/* Core totals summary card */}
      <section className="kb-glass rounded-[28px] p-5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-[13px] font-medium text-[var(--kb-text-muted)]">
              {period === 'month' ? '本月净结余' : `${selectedYear}年度净结余`}
            </p>
            <p
              className={`mt-1 tabular-nums text-[30px] font-bold leading-none tracking-tight ${
                activeNet >= 0 ? 'text-[var(--kb-text)]' : 'text-rose-500'
              }`}
            >
              {activeNet >= 0 ? '+' : '-'}¥
              {formatCents(Math.abs(activeNet), { masked: hideAmounts })}
            </p>
          </div>
          {period === 'year' && annualSummary.savingsRate !== null ? (
            <div className="text-right">
              <p className="text-[13px] text-[var(--kb-text-muted)]">年度结余率</p>
              <p className="mt-1 tabular-nums text-[17px] font-semibold text-[var(--kb-income)]">
                {Math.round(annualSummary.savingsRate * 100)}%
              </p>
            </div>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--kb-border)] pt-3.5">
          <div>
            <p className="text-[13px] text-[var(--kb-text-muted)]">
              {period === 'month' ? '本月总支出' : '年度总支出'}
            </p>
            <p className="mt-1 tabular-nums text-[17px] font-semibold text-[var(--kb-expense)]">
              ¥{formatCents(activeTotalExpense, { masked: hideAmounts })}
            </p>
          </div>
          <div>
            <p className="text-[13px] text-[var(--kb-text-muted)]">
              {period === 'month' ? '本月总收入' : '年度总收入'}
            </p>
            <p className="mt-1 tabular-nums text-[17px] font-semibold text-[var(--kb-income)]">
              ¥{formatCents(activeTotalIncome, { masked: hideAmounts })}
            </p>
          </div>
        </div>
      </section>

      {/* Annual 1-12 month bar comparison & monthly breakdown table */}
      {period === 'year' ? (
        <section className="kb-glass rounded-[28px] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[17px] font-semibold">1～12 月收支对比</h2>
            <div className="flex items-center gap-3 text-[13px] text-[var(--kb-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--kb-expense)]" />
                支出
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[var(--kb-income)]" />
                收入
              </span>
            </div>
          </div>

          {/* Responsive 12-month dual bar chart */}
          <div className="grid h-36 grid-cols-12 items-end gap-1 border-b border-[var(--kb-border)] pb-2">
            {annualSummary.months.map((m) => {
              const expH =
                m.expenseCents > 0
                  ? Math.max(6, Math.round((m.expenseCents / maxMonthlyBarCents) * 100))
                  : 0;
              const incH =
                m.incomeCents > 0
                  ? Math.max(6, Math.round((m.incomeCents / maxMonthlyBarCents) * 100))
                  : 0;
              return (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => onJumpToMonthLedger(m.yearMonth)}
                  aria-label={`${m.month}月：支出${formatCents(m.expenseCents)}，收入${formatCents(m.incomeCents)}`}
                  className="group flex h-full flex-col items-center justify-end gap-1.5 rounded-lg py-0.5 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                >
                  <div className="flex h-[96px] w-full items-end justify-center gap-[2px] px-0.5">
                    <div
                      className="kb-transition w-1/2 rounded-t-[4px] bg-[var(--kb-expense)]"
                      style={{ height: `${expH}%` }}
                    />
                    <div
                      className="kb-transition w-1/2 rounded-t-[4px] bg-[var(--kb-income)]"
                      style={{ height: `${incH}%` }}
                    />
                  </div>
                  <span className="tabular-nums text-[13px] text-[var(--kb-text-muted)] group-hover:text-[var(--kb-accent)]">
                    {m.month}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 12-month detail table */}
          <div className="mt-3 divide-y divide-[var(--kb-border)]">
            {annualSummary.months
              .filter((m) => m.count > 0)
              .map((m) => (
                <button
                  key={m.month}
                  type="button"
                  onClick={() => onJumpToMonthLedger(m.yearMonth)}
                  className="kb-transition grid w-full grid-cols-[40px_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-1.5 py-2.5 text-left text-[15px] hover:bg-black/[0.02] dark:hover:bg-white/[0.03]"
                >
                  <span className="whitespace-nowrap font-medium tabular-nums text-[var(--kb-text)]">
                    {m.month}月
                  </span>
                  <span className="truncate whitespace-nowrap text-right tabular-nums text-[13px] text-[var(--kb-expense)]">
                    支 {formatCents(m.expenseCents, { masked: hideAmounts, compact: true })}
                  </span>
                  <span className="truncate whitespace-nowrap text-right tabular-nums text-[13px] text-[var(--kb-income)]">
                    收 {formatCents(m.incomeCents, { masked: hideAmounts, compact: true })}
                  </span>
                  <span
                    className={`min-w-[74px] whitespace-nowrap text-right tabular-nums text-[15px] font-semibold ${
                      m.netCents >= 0 ? 'text-[var(--kb-text)]' : 'text-rose-500'
                    }`}
                  >
                    {m.netCents >= 0 ? '+' : '-'}
                    {formatCents(Math.abs(m.netCents), { masked: hideAmounts, compact: true })}
                  </span>
                </button>
              ))}
            {annualSummary.transactionCount === 0 ? (
              <p className="py-6 text-center text-[15px] text-[var(--kb-text-muted)]">
                {selectedYear}年暂无收支记录
              </p>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Category breakdown ranking */}
      <section className="kb-glass rounded-[28px] p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">
            {period === 'month' ? '本月分类占比' : '年度分类占比'}
          </h2>
          <div className="kb-glass-subtle inline-flex rounded-full p-0.5">
            <button
              type="button"
              onClick={() => setRankType('expense')}
              className={`kb-transition rounded-full px-3 py-1 text-[13px] font-medium ${
                rankType === 'expense'
                  ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              支出
            </button>
            <button
              type="button"
              onClick={() => setRankType('income')}
              className={`kb-transition rounded-full px-3 py-1 text-[13px] font-medium ${
                rankType === 'income'
                  ? 'bg-white text-[var(--kb-income)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              收入
            </button>
          </div>
        </div>

        {breakdown.length === 0 ? (
          <p className="py-6 text-center text-[15px] text-[var(--kb-text-muted)]">
            暂无{rankType === 'expense' ? '支出' : '收入'}分类数据
          </p>
        ) : (
          <div className="flex flex-col gap-3.5">
            {breakdown.map((item) => {
              const colorStyle = getCategoryColorStyle(item.color);
              return (
                <div key={item.categoryId} className="flex items-center gap-3">
                  <CategoryIcon icon={item.icon} color={item.color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex items-baseline justify-between gap-2">
                      <span className="truncate text-[15px] font-medium text-[var(--kb-text)]">
                        {item.name}
                        <span className="ml-1.5 text-[13px] font-normal text-[var(--kb-text-muted)]">
                          {item.percentage}%
                        </span>
                      </span>
                      <span className="shrink-0 tabular-nums text-[15px] font-semibold text-[var(--kb-text)]">
                        ¥{formatCents(item.amountCents, { masked: hideAmounts })}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
                      <div
                        className={`kb-transition h-full rounded-full ${colorStyle.bar}`}
                        style={{ width: `${Math.max(4, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
