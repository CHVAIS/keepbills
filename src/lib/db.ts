import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/defaultCategories';
import type { AppSettings, Category, Transaction } from '../types/models';

export const DB_NAME = 'keepbills-db';
export const DB_VERSION = 1;

interface KeepBillsDBSchema extends DBSchema {
  transactions: {
    key: string;
    value: Transaction;
    indexes: { 'by-date': string };
  };
  categories: {
    key: string;
    value: Category;
  };
  meta: {
    key: string;
    value: { key: string; value: AppSettings };
  };
}

let dbPromise: Promise<IDBPDatabase<KeepBillsDBSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<KeepBillsDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<KeepBillsDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('transactions')) {
          const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
          txStore.createIndex('by-date', 'date');
        }
        if (!db.objectStoreNames.contains('categories')) {
          db.createObjectStore('categories', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function resetDbConnectionForTest(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise;
    db.close();
    dbPromise = null;
  }
}

export async function initializeSeedData(): Promise<{
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}> {
  const db = await getDb();
  let categories = await db.getAll('categories');

  if (categories.length === 0) {
    const tx = db.transaction('categories', 'readwrite');
    for (const cat of DEFAULT_CATEGORIES) {
      await tx.store.put(cat);
    }
    await tx.done;
    categories = [...DEFAULT_CATEGORIES];
  }

  const settingsRecord = await db.get('meta', 'settings');
  let settings: AppSettings;
  if (!settingsRecord) {
    settings = { ...DEFAULT_SETTINGS };
    await db.put('meta', { key: 'settings', value: settings });
  } else {
    settings = { ...DEFAULT_SETTINGS, ...settingsRecord.value };
  }

  const transactions = await db.getAll('transactions');
  return { transactions, categories, settings };
}

export async function saveTransaction(txItem: Transaction): Promise<void> {
  const db = await getDb();
  await db.put('transactions', txItem);
}

export async function removeTransaction(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('transactions', id);
}

export async function saveCategory(cat: Category): Promise<void> {
  const db = await getDb();
  await db.put('categories', cat);
}

/**
 * Safely delete a category:
 * - Prevents deleting the last active (non-archived) category of that type.
 * - Soft-archives if referenced by existing transactions so historical stats stay intact.
 * - Hard-deletes if unreferenced.
 */
export async function deleteOrArchiveCategory(id: string): Promise<'archived' | 'deleted'> {
  const db = await getDb();
  const categories = await db.getAll('categories');
  const target = categories.find((c) => c.id === id);
  if (!target) {
    throw new Error('分类不存在');
  }

  const activeSameType = categories.filter((c) => c.type === target.type && !c.archived);
  if (!target.archived && activeSameType.length <= 1) {
    throw new Error('至少保留一个可用分类');
  }

  const transactions = await db.getAll('transactions');
  const isReferenced = transactions.some((t) => t.categoryId === id);

  if (isReferenced) {
    await db.put('categories', { ...target, archived: true });
    return 'archived';
  }

  await db.delete('categories', id);
  return 'deleted';
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDb();
  await db.put('meta', { key: 'settings', value: settings });
}

export async function replaceAllData(data: {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['transactions', 'categories', 'meta'], 'readwrite');
  await tx.objectStore('transactions').clear();
  await tx.objectStore('categories').clear();

  for (const item of data.transactions) {
    await tx.objectStore('transactions').put(item);
  }
  for (const cat of data.categories) {
    await tx.objectStore('categories').put(cat);
  }
  await tx.objectStore('meta').put({ key: 'settings', value: data.settings });
  await tx.done;
}

export async function mergeBackupData(data: {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
}): Promise<{ addedTransactions: number; addedCategories: number }> {
  const db = await getDb();
  const existingTx = await db.getAll('transactions');
  const existingCats = await db.getAll('categories');
  const existingSettingsRec = await db.get('meta', 'settings');

  const txMap = new Map(existingTx.map((t) => [t.id, t]));
  const catMap = new Map(existingCats.map((c) => [c.id, c]));

  let addedTransactions = 0;
  let addedCategories = 0;

  const idbTx = db.transaction(['transactions', 'categories', 'meta'], 'readwrite');

  for (const cat of data.categories) {
    if (!catMap.has(cat.id)) {
      addedCategories += 1;
      await idbTx.objectStore('categories').put(cat);
    }
  }

  for (const item of data.transactions) {
    const existing = txMap.get(item.id);
    if (!existing) {
      addedTransactions += 1;
      await idbTx.objectStore('transactions').put(item);
    } else if (item.updatedAt > existing.updatedAt) {
      await idbTx.objectStore('transactions').put(item);
    }
  }

  const currentSettings = existingSettingsRec?.value ?? DEFAULT_SETTINGS;
  const mergedSettings: AppSettings = {
    ...data.settings,
    ...currentSettings,
    monthlyBudgetCents:
      currentSettings.monthlyBudgetCents > 0
        ? currentSettings.monthlyBudgetCents
        : data.settings.monthlyBudgetCents,
  };
  await idbTx.objectStore('meta').put({ key: 'settings', value: mergedSettings });
  await idbTx.done;

  return { addedTransactions, addedCategories };
}
