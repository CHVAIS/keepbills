import { Calendar, Check, Delete, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createCalculatorState, reduceCalculator, type CalcKey } from '../lib/calculator';
import { formatCents, getLocalTodayStr, shiftLocalDays } from '../lib/money';
import type { Category, Transaction, TransactionType } from '../types/models';
import { CategoryIcon } from './CategoryIcon';

interface KeypadSheetProps {
  open: boolean;
  editingTransaction: Transaction | null;
  expenseCategories: Category[];
  incomeCategories: Category[];
  onClose: () => void;
  onSave: (input: {
    id?: string;
    type: TransactionType;
    amountCents: number;
    categoryId: string;
    date: string;
    note: string;
  }) => Promise<unknown>;
  onDelete?: (id: string) => Promise<void>;
}

export function KeypadSheet({
  open,
  editingTransaction,
  expenseCategories,
  incomeCategories,
  onClose,
  onSave,
  onDelete,
}: KeypadSheetProps) {
  const [type, setType] = useState<TransactionType>('expense');
  const [categoryId, setCategoryId] = useState<string>('');
  const [date, setDate] = useState<string>(() => getLocalTodayStr());
  const [note, setNote] = useState<string>('');
  const [calcState, setCalcState] = useState(() => createCalculatorState());
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dateInputRef = useRef<HTMLInputElement>(null);

  const availableCategories = useMemo(
    () => (type === 'expense' ? expenseCategories : incomeCategories),
    [type, expenseCategories, incomeCategories]
  );

  // Sync initial form state whenever sheet opens or editingTransaction changes
  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    if (editingTransaction) {
      setType(editingTransaction.type);
      setCategoryId(editingTransaction.categoryId);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
      setCalcState(createCalculatorState(editingTransaction.amountCents));
    } else {
      setType('expense');
      setCategoryId(expenseCategories[0]?.id ?? '');
      setDate(getLocalTodayStr());
      setNote('');
      setCalcState(createCalculatorState());
    }
  }, [open, editingTransaction, expenseCategories]);

  // Keep selected category valid when switching type
  useEffect(() => {
    if (!open) return;
    const exists = availableCategories.some((c) => c.id === categoryId);
    if (!exists && availableCategories[0]) {
      setCategoryId(availableCategories[0].id);
    }
  }, [open, availableCategories, categoryId]);

  if (!open) return null;

  const todayStr = getLocalTodayStr();
  const yesterdayStr = shiftLocalDays(todayStr, -1);

  const handleTypeSwitch = (nextType: TransactionType) => {
    if (nextType === type) return;
    setType(nextType);
    const list = nextType === 'expense' ? expenseCategories : incomeCategories;
    if (list[0]) {
      setCategoryId(list[0].id);
    }
  };

  const handleKey = (key: CalcKey) => {
    setCalcState((prev) => reduceCalculator(prev, key));
  };

  const handleSubmit = async () => {
    if (!calcState.previewCents || !categoryId || submitting) return;
    setSubmitting(true);
    try {
      await onSave({
        id: editingTransaction?.id,
        type,
        amountCents: calcState.previewCents,
        categoryId,
        date,
        note,
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingTransaction || !onDelete || submitting) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setSubmitting(true);
    try {
      await onDelete(editingTransaction.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const canSubmit = Boolean(calcState.previewCents && categoryId) && !submitting;
  const dateDisplayLabel =
    date === todayStr ? '今天' : date === yesterdayStr ? '昨天' : date.slice(5).replace('-', '/');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-[3px] dark:bg-black/60"
      role="dialog"
      aria-modal="true"
      aria-label={editingTransaction ? '编辑账单' : '记一笔'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kb-glass-elevated w-full max-w-[430px] rounded-t-[32px] px-4 pt-2.5 kb-safe-bottom">
        {/* Sheet grabber & top bar */}
        <div className="mb-2 flex items-center justify-between">
          <div className="w-10">
            {editingTransaction && onDelete ? (
              <button
                type="button"
                onClick={() => void handleDelete()}
                aria-label={confirmDelete ? '确认删除' : '删除账单'}
                className={`kb-transition inline-flex h-9 items-center justify-center rounded-full px-2.5 text-[13px] font-medium ${
                  confirmDelete
                    ? 'bg-rose-500 text-white'
                    : 'text-rose-500 hover:bg-rose-500/10'
                }`}
              >
                {confirmDelete ? '确认删' : <Trash2 className="h-[18px] w-[18px]" />}
              </button>
            ) : null}
          </div>

          {/* Connected segmented control for Expense / Income */}
          <div
            role="tablist"
            aria-label="收支类型"
            className="kb-glass-subtle inline-flex rounded-full p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={type === 'expense'}
              onClick={() => handleTypeSwitch('expense')}
              className={`kb-transition rounded-full px-5 py-1 text-[15px] font-medium ${
                type === 'expense'
                  ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              支出
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={type === 'income'}
              onClick={() => handleTypeSwitch('income')}
              className={`kb-transition rounded-full px-5 py-1 text-[15px] font-medium ${
                type === 'income'
                  ? 'bg-white text-[var(--kb-income)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              收入
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="收起记账面板"
            className="kb-transition inline-flex h-9 w-10 items-center justify-center rounded-full text-[var(--kb-text-muted)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Amount & expression readout */}
        <div className="mb-3 flex items-baseline justify-between px-1">
          <div className="min-w-0 flex-1 pr-2">
            {calcState.error ? (
              <p className="text-[13px] font-medium text-rose-500">{calcState.error}</p>
            ) : calcState.hasOperator ? (
              <p className="truncate text-[13px] text-[var(--kb-text-muted)] tabular-nums">
                算式 {calcState.expression}
              </p>
            ) : (
              <p className="text-[13px] text-[var(--kb-text-muted)]">
                {editingTransaction ? '修改金额或分类' : '选分类并输金额'}
              </p>
            )}
          </div>
          <div className="flex items-baseline gap-1 text-right">
            <span
              className={`text-[17px] font-semibold ${
                type === 'income' ? 'text-[var(--kb-income)]' : 'text-[var(--kb-text-muted)]'
              }`}
            >
              ¥
            </span>
            <span
              data-testid="keypad-amount-display"
              className={`tabular-nums text-[32px] font-bold tracking-tight ${
                type === 'income' ? 'text-[var(--kb-income)]' : 'text-[var(--kb-text)]'
              }`}
            >
              {calcState.hasOperator && calcState.previewCents
                ? formatCents(calcState.previewCents)
                : calcState.expression || '0.00'}
            </span>
          </div>
        </div>

        {/* Flat category grid */}
        <div className="mb-3 grid max-h-[152px] grid-cols-5 gap-1.5 overflow-y-auto py-0.5">
          {availableCategories.map((cat) => {
            const selected = cat.id === categoryId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryId(cat.id)}
                className={`kb-transition flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 ${
                  selected
                    ? 'bg-[var(--kb-accent)]/12 ring-2 ring-[var(--kb-accent)]'
                    : 'hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                }`}
              >
                <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
                <span
                  className={`max-w-full truncate px-1 text-[13px] ${
                    selected ? 'font-semibold text-[var(--kb-accent)]' : 'text-[var(--kb-text)]'
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Date quick strip + Note input (>=16px) */}
        <div className="mb-2.5 flex items-center gap-2">
          <div className="kb-glass-subtle flex shrink-0 items-center rounded-2xl p-1">
            <button
              type="button"
              onClick={() => setDate(todayStr)}
              className={`kb-transition rounded-xl px-2.5 py-1 text-[13px] font-medium ${
                date === todayStr
                  ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              今天
            </button>
            <button
              type="button"
              onClick={() => setDate(yesterdayStr)}
              className={`kb-transition rounded-xl px-2.5 py-1 text-[13px] font-medium ${
                date === yesterdayStr
                  ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              昨天
            </button>
            <button
              type="button"
              onClick={() => dateInputRef.current?.showPicker?.() ?? dateInputRef.current?.click()}
              aria-label="选择日期"
              className={`kb-transition relative inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[13px] font-medium ${
                date !== todayStr && date !== yesterdayStr
                  ? 'bg-white text-[var(--kb-accent)] shadow-sm dark:bg-white/15'
                  : 'text-[var(--kb-text-muted)]'
              }`}
            >
              <Calendar className="h-3.5 w-3.5" />
              {date !== todayStr && date !== yesterdayStr ? (
                <span className="tabular-nums">{dateDisplayLabel}</span>
              ) : null}
              <input
                ref={dateInputRef}
                type="date"
                value={date}
                onChange={(e) => {
                  if (e.target.value) setDate(e.target.value);
                }}
                className="sr-only"
                tabIndex={-1}
              />
            </button>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="加备注（选填）"
            maxLength={40}
            className="kb-glass-subtle min-w-0 flex-1 rounded-2xl px-3 py-1.5 text-[16px] text-[var(--kb-text)] placeholder:text-[var(--kb-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--kb-accent)]"
          />
        </div>

        {/* Calculator numeric keypad */}
        <div className="grid grid-cols-4 gap-2 pb-1">
          {(['7', '8', '9'] as CalcKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleKey(k)}
              className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-medium tabular-nums active:scale-95"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKey('BACKSPACE')}
            aria-label="退格"
            className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[var(--kb-text)] active:scale-95"
          >
            <Delete className="h-5 w-5" />
          </button>

          {(['4', '5', '6'] as CalcKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleKey(k)}
              className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-medium tabular-nums active:scale-95"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKey('+')}
            aria-label="加"
            className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-semibold text-[var(--kb-accent)] active:scale-95"
          >
            +
          </button>

          {(['1', '2', '3'] as CalcKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => handleKey(k)}
              className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-medium tabular-nums active:scale-95"
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKey('-')}
            aria-label="减"
            className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-semibold text-[var(--kb-accent)] active:scale-95"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => handleKey('.')}
            className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-semibold active:scale-95"
          >
            .
          </button>
          <button
            type="button"
            onClick={() => handleKey('0')}
            className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[20px] font-medium tabular-nums active:scale-95"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleKey('00')}
            className="kb-transition kb-glass-subtle flex h-12 items-center justify-center rounded-2xl text-[17px] font-medium tabular-nums active:scale-95"
          >
            00
          </button>

          {calcState.hasOperator ? (
            <button
              type="button"
              onClick={() => handleKey('EQUALS')}
              className="kb-transition flex h-12 items-center justify-center rounded-2xl bg-[var(--kb-accent)]/15 text-[20px] font-semibold text-[var(--kb-accent)] active:scale-95"
            >
              =
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => void handleSubmit()}
              className={`kb-transition flex h-12 items-center justify-center gap-1 rounded-2xl text-[15px] font-semibold text-white active:scale-95 ${
                canSubmit
                  ? 'bg-[var(--kb-accent)] shadow-[0_6px_16px_rgba(10,132,255,0.35)]'
                  : 'bg-[var(--kb-accent)]/40 opacity-60'
              }`}
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
              <span>{editingTransaction ? '保存' : '完成'}</span>
            </button>
          )}
        </div>

        {/* Direct save CTA when operator is active so user never needs extra tap */}
        {calcState.hasOperator ? (
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
            className={`kb-transition mt-1.5 flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl text-[15px] font-semibold text-white active:scale-[0.99] ${
              canSubmit
                ? 'bg-[var(--kb-accent)] shadow-[0_6px_16px_rgba(10,132,255,0.35)]'
                : 'bg-[var(--kb-accent)]/40 opacity-60'
            }`}
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
            <span>
              {editingTransaction ? '保存修改' : '直接入账'}
              {calcState.previewCents ? ` ¥${formatCents(calcState.previewCents)}` : ''}
            </span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
