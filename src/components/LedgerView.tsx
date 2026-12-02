import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { groupTransactionsByDay } from '../lib/analytics';
import {
  formatCents,
  formatChineseDateLabel,
  formatYearMonthChinese,
  getLocalTodayStr,
  shiftYearMonth,
} from '../lib/money';
import type { Category, MonthlySummary, Transaction } from '../types/models';
import { CategoryIcon } from './CategoryIcon';

interface LedgerViewProps {
  yearMonth: string;
  onChangeYearMonth: (next: string) => void;
  summary: MonthlySummary;
  categoriesMap: Map<string, Category>;
  hideAmounts: boolean;
  onToggleHideAmounts: () => void;
  onOpenSettings: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onOpenNewKeypad: () => void;
}

export function LedgerView({
  yearMonth,
  onChangeYearMonth,
  summary,
  categoriesMap,
  hideAmounts,
  onToggleHideAmounts,
  onOpenSettings,
  onEditTransaction,
  onOpenNewKeypad,
}: LedgerViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState<string | null>(null);

  const todayStr = getLocalTodayStr();

  const allMonthItems = useMemo(
    () => summary.dailyGroups.flatMap((g) => g.items),
    [summary.dailyGroups]
  );

  const usedCategoriesInMonth = useMemo(() => {
    const ids = new Set<string>();
    for (const item of allMonthItems) {
      ids.add(item.categoryId);
    }
    return Array.from(ids)
      .map((id) => categoriesMap.get(id))
      .filter((c): c is Category => Boolean(c));
  }, [allMonthItems, categoriesMap]);

  const filteredGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && !filterCategoryId) {
      return summary.dailyGroups;
    }

    const filteredItems = allMonthItems.filter((item) => {
      if (filterCategoryId && item.categoryId !== filterCategoryId) return false;
      if (!q) return true;
      const catName = categoriesMap.get(item.categoryId)?.name.toLowerCase() ?? '';
      return catName.includes(q) || item.note.toLowerCase().includes(q);
    });

    return groupTransactionsByDay(filteredItems);
  }, [summary.dailyGroups, allMonthItems, searchQuery, filterCategoryId, categoriesMap]);

  const budgetPercent =
    summary.budgetCents > 0 ? Math.min(100, Math.round(summary.budgetRatio * 100)) : 0;
  const isOverBudget = summary.budgetCents > 0 && summary.remainingCents < 0;
  const isWarningBudget =
    summary.budgetCents > 0 && !isOverBudget && summary.budgetRatio >= 0.85;

  const progressColor = isOverBudget
    ? 'bg-rose-500'
    : isWarningBudget
      ? 'bg-amber-500'
      : 'bg-[var(--kb-accent)]';

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col gap-4 px-4 pb-28 kb-safe-top">
      {/* Top month switcher & settings trigger */}
      <header className="flex items-center justify-between pt-1">
        <div className="kb-glass flex items-center gap-1 rounded-full px-1.5 py-1">
          <button
            type="button"
            onClick={() => onChangeYearMonth(shiftYearMonth(yearMonth, -1))}
            aria-label="上个月"
            className="kb-transition flex h-8 w-8 items-center justify-center rounded-full text-[var(--kb-text)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h1 className="px-1.5 text-[17px] font-semibold tracking-tight tabular-nums">
            {formatYearMonthChinese(yearMonth)}
          </h1>
          <button
            type="button"
            onClick={() => onChangeYearMonth(shiftYearMonth(yearMonth, 1))}
            aria-label="下个月"
            className="kb-transition flex h-8 w-8 items-center justify-center rounded-full text-[var(--kb-text)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleHideAmounts}
            aria-label={hideAmounts ? '显示金额' : '隐藏金额'}
            className="kb-glass kb-transition flex h-10 w-10 items-center justify-center rounded-full text-[var(--kb-text)] active:scale-95"
          >
            {hideAmounts ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="设置与备份"
            className="kb-glass kb-transition flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[15px] font-medium text-[var(--kb-text)] active:scale-95"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>设置</span>
          </button>
        </div>
      </header>

      {/* Primary summary + monthly budget glass card */}
      <section className="kb-glass rounded-[28px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-medium text-[var(--kb-text-muted)]">本月支出</p>
            <p className="mt-1 tabular-nums text-[32px] font-bold leading-none tracking-tight text-[var(--kb-text)]">
              ¥{formatCents(summary.expenseCents, { masked: hideAmounts })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[13px] font-medium text-[var(--kb-text-muted)]">本月收入</p>
            <p className="mt-1.5 tabular-nums text-[17px] font-semibold text-[var(--kb-income)]">
              ¥{formatCents(summary.incomeCents, { masked: hideAmounts })}
            </p>
          </div>
        </div>

        <div className="mt-4 border-t border-[var(--kb-border)] pt-3.5">
          {summary.budgetCents > 0 ? (
            <div>
              <div className="mb-2 flex items-baseline justify-between gap-2 text-[13px]">
                <span className="font-medium text-[var(--kb-text-muted)]">
                  {isOverBudget ? '已超预算' : '预算剩余'}
                </span>
                <span
                  className={`tabular-nums text-[15px] font-semibold ${
                    isOverBudget ? 'text-rose-500' : 'text-[var(--kb-text)]'
                  }`}
                >
                  ¥{formatCents(Math.abs(summary.remainingCents), { masked: hideAmounts })}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/[0.07] dark:bg-white/[0.10]">
                <div
                  className={`kb-transition h-full rounded-full ${progressColor}`}
                  style={{ width: `${budgetPercent}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[13px] text-[var(--kb-text-muted)]">
                <span className="tabular-nums">
                  月预算 ¥{formatCents(summary.budgetCents, { masked: hideAmounts })}
                </span>
                {summary.dailyAllowanceCents !== null ? (
                  <span className="tabular-nums">
                    余日可花 ¥{formatCents(summary.dailyAllowanceCents, { masked: hideAmounts })}/天
                  </span>
                ) : (
                  <span className="tabular-nums">已用 {Math.round(summary.budgetRatio * 100)}%</span>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="text-[13px] text-[var(--kb-text-muted)]">
                本月净结余{' '}
                <span
                  className={`tabular-nums font-semibold ${
                    summary.netCents >= 0 ? 'text-[var(--kb-income)]' : 'text-rose-500'
                  }`}
                >
                  {summary.netCents >= 0 ? '+' : '-'}¥
                  {formatCents(Math.abs(summary.netCents), { masked: hideAmounts })}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenSettings}
                className="text-[13px] font-medium text-[var(--kb-accent)]"
              >
                设月度预算
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Search & quick category filter */}
      {allMonthItems.length > 0 ? (
        <section className="flex flex-col gap-2.5">
          <div className="kb-glass flex items-center gap-2 rounded-2xl px-3.5 py-2">
            <Search className="h-4 w-4 shrink-0 text-[var(--kb-text-muted)]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜备注或分类"
              className="min-w-0 flex-1 bg-transparent text-[16px] text-[var(--kb-text)] placeholder:text-[var(--kb-text-muted)] focus:outline-none"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="清空搜索"
                className="text-[var(--kb-text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          {usedCategoriesInMonth.length > 1 ? (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setFilterCategoryId(null)}
                className={`kb-transition shrink-0 rounded-full px-3.5 py-1 text-[13px] font-medium ${
                  filterCategoryId === null
                    ? 'bg-[var(--kb-accent)] text-white'
                    : 'kb-glass text-[var(--kb-text-muted)]'
                }`}
              >
                全部
              </button>
              {usedCategoriesInMonth.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setFilterCategoryId((prev) => (prev === cat.id ? null : cat.id))
                  }
                  className={`kb-transition shrink-0 rounded-full px-3.5 py-1 text-[13px] font-medium ${
                    filterCategoryId === cat.id
                      ? 'bg-[var(--kb-accent)] text-white'
                      : 'kb-glass text-[var(--kb-text)]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Daily grouped transactions */}
      {filteredGroups.length === 0 ? (
        <div className="kb-glass flex flex-col items-center justify-center rounded-[28px] px-6 py-12 text-center">
          <p className="text-[17px] font-semibold text-[var(--kb-text)]">
            {allMonthItems.length === 0 ? '本月还没有记账' : '没有匹配的账单'}
          </p>
          <p className="mt-1.5 text-[15px] text-[var(--kb-text-muted)]">
            {allMonthItems.length === 0
              ? '点下方「记账」按钮，3 秒记下一笔'
              : '换个关键词或清除分类筛选试试'}
          </p>
          {allMonthItems.length === 0 ? (
            <button
              type="button"
              onClick={onOpenNewKeypad}
              className="kb-transition mt-5 rounded-full bg-[var(--kb-accent)] px-6 py-2.5 text-[15px] font-semibold text-white active:scale-95"
            >
              马上记一笔
            </button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredGroups.map((group) => (
            <section key={group.date} className="kb-glass overflow-hidden rounded-[24px]">
              <div className="flex items-center justify-between border-b border-[var(--kb-border)] px-4 py-2.5 text-[13px] text-[var(--kb-text-muted)]">
                <span className="font-medium">{formatChineseDateLabel(group.date, todayStr)}</span>
                <div className="flex items-center gap-3 tabular-nums">
                  {group.incomeCents > 0 ? (
                    <span className="text-[var(--kb-income)]">
                      收 ¥{formatCents(group.incomeCents, { masked: hideAmounts })}
                    </span>
                  ) : null}
                  {group.expenseCents > 0 ? (
                    <span>支 ¥{formatCents(group.expenseCents, { masked: hideAmounts })}</span>
                  ) : null}
                </div>
              </div>

              <div className="divide-y divide-[var(--kb-border)]">
                {group.items.map((tx) => {
                  const cat = categoriesMap.get(tx.categoryId);
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => onEditTransaction(tx)}
                      className="kb-transition flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-black/[0.025] active:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                    >
                      <CategoryIcon
                        icon={cat?.icon ?? 'sparkles'}
                        color={cat?.color ?? 'slate'}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[17px] font-medium text-[var(--kb-text)]">
                          {cat?.name ?? '已删除分类'}
                        </p>
                        {tx.note ? (
                          <p className="truncate text-[13px] text-[var(--kb-text-muted)]">
                            {tx.note}
                          </p>
                        ) : null}
                      </div>
                      <span
                        className={`shrink-0 tabular-nums text-[17px] font-semibold ${
                          tx.type === 'income' ? 'text-[var(--kb-income)]' : 'text-[var(--kb-text)]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}¥
                        {formatCents(tx.amountCents, { masked: hideAmounts })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
