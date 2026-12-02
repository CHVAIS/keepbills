import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SETTINGS } from '../constants/defaultCategories';
import { computeAnnualSummary, computeMonthlySummary } from '../lib/analytics';
import {
  buildBackupFilename,
  buildCsvReport,
  createBackupPayload,
  parseAndValidateBackupJson,
  shareOrDownloadTextFile,
} from '../lib/backup';
import {
  deleteOrArchiveCategory,
  initializeSeedData,
  mergeBackupData,
  removeTransaction,
  replaceAllData,
  saveCategory,
  saveSettings,
  saveTransaction,
} from '../lib/db';
import { getLocalYearMonthStr } from '../lib/money';
import type {
  AppSettings,
  Category,
  CategoryColorKey,
  CategoryIconKey,
  ThemePreference,
  Transaction,
  TransactionType,
} from '../types/models';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useKeepBillsStore() {
  const [ready, setReady] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  const [selectedYearMonth, setSelectedYearMonth] = useState<string>(() => getLocalYearMonthStr());
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());

  const reloadAll = useCallback(async () => {
    const data = await initializeSeedData();
    setTransactions(data.transactions);
    setCategories(data.categories);
    setSettings(data.settings);
    return data;
  }, []);

  useEffect(() => {
    void reloadAll().then(() => {
      setReady(true);
    });
  }, [reloadAll]);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark =
        settings.theme === 'dark' || (settings.theme === 'system' && Boolean(mediaQuery?.matches));
      root.classList.toggle('dark', isDark);
    };

    applyTheme();
    mediaQuery?.addEventListener?.('change', applyTheme);
    return () => {
      mediaQuery?.removeEventListener?.('change', applyTheme);
    };
  }, [settings.theme]);

  const categoriesMap = useMemo(() => {
    return new Map(categories.map((cat) => [cat.id, cat]));
  }, [categories]);

  const activeExpenseCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === 'expense' && !c.archived)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  const activeIncomeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.type === 'income' && !c.archived)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  const monthlySummary = useMemo(
    () =>
      computeMonthlySummary(
        transactions,
        categoriesMap,
        selectedYearMonth,
        settings.monthlyBudgetCents
      ),
    [transactions, categoriesMap, selectedYearMonth, settings.monthlyBudgetCents]
  );

  const annualSummary = useMemo(
    () => computeAnnualSummary(transactions, categoriesMap, selectedYear),
    [transactions, categoriesMap, selectedYear]
  );

  const addOrUpdateTransaction = useCallback(
    async (input: {
      id?: string;
      type: TransactionType;
      amountCents: number;
      categoryId: string;
      date: string;
      note: string;
    }) => {
      const now = Date.now();
      const existing = input.id ? transactions.find((t) => t.id === input.id) : undefined;
      const record: Transaction = {
        id: existing ? existing.id : createId('tx'),
        type: input.type,
        amountCents: input.amountCents,
        categoryId: input.categoryId,
        date: input.date,
        note: input.note.trim(),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };
      await saveTransaction(record);
      setTransactions((prev) => {
        if (existing) {
          return prev.map((item) => (item.id === record.id ? record : item));
        }
        return [record, ...prev];
      });
      return record;
    },
    [transactions]
  );

  const deleteTransaction = useCallback(async (id: string) => {
    await removeTransaction(id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      await saveSettings(next);
    },
    [settings]
  );

  const setTheme = useCallback(
    (theme: ThemePreference) => updateSettings({ theme }),
    [updateSettings]
  );

  const upsertCategory = useCallback(
    async (input: {
      id?: string;
      name: string;
      type: TransactionType;
      icon: CategoryIconKey;
      color: CategoryColorKey;
    }) => {
      const trimmed = input.name.trim();
      if (!trimmed) {
        throw new Error('分类名称不能为空');
      }
      const existing = input.id ? categories.find((c) => c.id === input.id) : undefined;
      const sameTypeCount = categories.filter((c) => c.type === input.type).length;
      const nextCat: Category = existing
        ? {
            ...existing,
            name: trimmed,
            icon: input.icon,
            color: input.color,
            archived: false,
          }
        : {
            id: createId(input.type === 'expense' ? 'exp' : 'inc'),
            name: trimmed,
            type: input.type,
            icon: input.icon,
            color: input.color,
            order: sameTypeCount + 1,
          };

      await saveCategory(nextCat);
      setCategories((prev) => {
        if (existing) {
          return prev.map((c) => (c.id === nextCat.id ? nextCat : c));
        }
        return [...prev, nextCat];
      });
      return nextCat;
    },
    [categories]
  );

  const removeCategory = useCallback(async (id: string) => {
    const mode = await deleteOrArchiveCategory(id);
    setCategories((prev) => {
      if (mode === 'deleted') {
        return prev.filter((c) => c.id !== id);
      }
      return prev.map((c) => (c.id === id ? { ...c, archived: true } : c));
    });
    return mode;
  }, []);

  const exportJsonBackup = useCallback(async () => {
    const payload = createBackupPayload({ transactions, categories, settings });
    const filename = buildBackupFilename('json', 'backup');
    const result = await shareOrDownloadTextFile({
      filename,
      content: JSON.stringify(payload, null, 2),
      mimeType: 'application/json;charset=utf-8',
    });
    await updateSettings({ lastBackupAt: Date.now() });
    return { result, filename };
  }, [transactions, categories, settings, updateSettings]);

  const exportCsv = useCallback(
    async (scope: 'all' | 'year' | 'month') => {
      let filtered = transactions;
      let scopeLabel = 'all';
      if (scope === 'year') {
        filtered = transactions.filter((t) => t.date.startsWith(`${selectedYear}-`));
        scopeLabel = String(selectedYear);
      } else if (scope === 'month') {
        filtered = transactions.filter((t) => t.date.startsWith(`${selectedYearMonth}-`));
        scopeLabel = selectedYearMonth;
      }
      const csv = buildCsvReport(filtered, categoriesMap);
      const filename = buildBackupFilename('csv', scopeLabel);
      const result = await shareOrDownloadTextFile({
        filename,
        content: csv,
        mimeType: 'text/csv;charset=utf-8',
      });
      return { result, filename, count: filtered.length };
    },
    [transactions, categoriesMap, selectedYear, selectedYearMonth]
  );

  const importJsonBackup = useCallback(
    async (rawText: string, mode: 'merge' | 'replace') => {
      const payload = parseAndValidateBackupJson(rawText);
      if (mode === 'replace') {
        await replaceAllData(payload);
        await reloadAll();
        return {
          mode,
          addedTransactions: payload.transactions.length,
          totalTransactions: payload.transactions.length,
        };
      }
      const res = await mergeBackupData(payload);
      const fresh = await reloadAll();
      return {
        mode,
        addedTransactions: res.addedTransactions,
        totalTransactions: fresh.transactions.length,
      };
    },
    [reloadAll]
  );

  return {
    ready,
    transactions,
    categories,
    categoriesMap,
    activeExpenseCategories,
    activeIncomeCategories,
    settings,
    selectedYearMonth,
    setSelectedYearMonth,
    selectedYear,
    setSelectedYear,
    monthlySummary,
    annualSummary,
    addOrUpdateTransaction,
    deleteTransaction,
    updateSettings,
    setTheme,
    upsertCategory,
    removeCategory,
    exportJsonBackup,
    exportCsv,
    importJsonBackup,
  };
}
