import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '../../constants/defaultCategories';
import type { Category, Transaction } from '../../types/models';
import {
  buildCsvReport,
  createBackupPayload,
  parseAndValidateBackupJson,
} from '../backup';
import {
  DB_NAME,
  deleteOrArchiveCategory,
  initializeSeedData,
  mergeBackupData,
  replaceAllData,
  resetDbConnectionForTest,
  saveCategory,
  saveTransaction,
} from '../db';

async function clearIndexedDb(): Promise<void> {
  await resetDbConnectionForTest();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

describe('indexedDB persistence and backup', () => {
  beforeEach(async () => {
    await clearIndexedDb();
  });

  it('seeds default categories on first launch', async () => {
    const data = await initializeSeedData();
    expect(data.categories.length).toBe(14);
    expect(data.transactions).toHaveLength(0);
    expect(data.settings.autoOpenKeypad).toBe(true);
  });

  it('soft-archives a category referenced by transactions and hard-deletes unused ones', async () => {
    await initializeSeedData();
    const customUsed: Category = {
      id: 'exp-coffee',
      name: '咖啡',
      type: 'expense',
      icon: 'coffee',
      color: 'amber',
      order: 20,
    };
    const customUnused: Category = {
      id: 'exp-unused',
      name: '闲置',
      type: 'expense',
      icon: 'sparkles',
      color: 'slate',
      order: 21,
    };
    await saveCategory(customUsed);
    await saveCategory(customUnused);

    const tx: Transaction = {
      id: 'tx-1',
      type: 'expense',
      amountCents: 3200,
      categoryId: 'exp-coffee',
      date: '2026-12-02',
      note: '拿铁',
      createdAt: 1,
      updatedAt: 1,
    };
    await saveTransaction(tx);

    const usedResult = await deleteOrArchiveCategory('exp-coffee');
    const unusedResult = await deleteOrArchiveCategory('exp-unused');

    expect(usedResult).toBe('archived');
    expect(unusedResult).toBe('deleted');

    const reloaded = await initializeSeedData();
    const coffee = reloaded.categories.find((c) => c.id === 'exp-coffee');
    const unused = reloaded.categories.find((c) => c.id === 'exp-unused');
    expect(coffee?.archived).toBe(true);
    expect(unused).toBeUndefined();
  });

  it('validates JSON backup and supports merge and replace restores', async () => {
    const seed = await initializeSeedData();
    const txA: Transaction = {
      id: 'tx-a',
      type: 'expense',
      amountCents: 1800,
      categoryId: 'exp-food',
      date: '2026-12-01',
      note: '早餐',
      createdAt: 10,
      updatedAt: 10,
    };
    await saveTransaction(txA);

    const backupPayload = createBackupPayload({
      transactions: [
        txA,
        {
          id: 'tx-b',
          type: 'income',
          amountCents: 50000,
          categoryId: 'inc-bonus',
          date: '2026-12-02',
          note: '外快',
          createdAt: 20,
          updatedAt: 20,
        },
      ],
      categories: seed.categories,
      settings: { ...DEFAULT_SETTINGS, monthlyBudgetCents: 300000 },
    });

    const parsed = parseAndValidateBackupJson(JSON.stringify(backupPayload));
    const mergeStats = await mergeBackupData(parsed);
    expect(mergeStats.addedTransactions).toBe(1);

    const afterMerge = await initializeSeedData();
    expect(afterMerge.transactions).toHaveLength(2);

    await replaceAllData({
      transactions: [txA],
      categories: seed.categories,
      settings: { ...DEFAULT_SETTINGS, monthlyBudgetCents: 500000 },
    });
    const afterReplace = await initializeSeedData();
    expect(afterReplace.transactions).toHaveLength(1);
    expect(afterReplace.settings.monthlyBudgetCents).toBe(500000);
  });

  it('rejects malformed or invalid backup JSON', () => {
    expect(() => parseAndValidateBackupJson('{not-json')).toThrow();
    expect(() => parseAndValidateBackupJson(JSON.stringify({ app: 'Other', version: 1 }))).toThrow();
    expect(() =>
      parseAndValidateBackupJson(
        JSON.stringify({
          app: 'KeepBills',
          version: 1,
          categories: [{ id: 'exp-food', name: '餐饮', type: 'expense' }],
          transactions: [{ id: 'bad', type: 'expense', amountCents: -10, categoryId: 'exp-food', date: '2026-12-02' }],
        })
      )
    ).toThrow();
  });

  it('exports UTF-8 BOM CSV with escaped quotes and commas', () => {
    const catsMap = new Map<string, Category>([
      [
        'exp-food',
        { id: 'exp-food', name: '餐饮', type: 'expense', icon: 'utensils', color: 'orange', order: 1 },
      ],
    ]);
    const csv = buildCsvReport(
      [
        {
          id: '1',
          type: 'expense',
          amountCents: 2850,
          categoryId: 'exp-food',
          date: '2026-12-02',
          note: '咖啡, "特大杯"',
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      catsMap
    );

    expect(csv.startsWith('\uFEFF日期,类型,分类,金额(元),备注\n')).toBe(true);
    expect(csv).toContain('2026-12-02,支出,餐饮,28.50,"咖啡, ""特大杯"""');
  });
});
