import { DEFAULT_SETTINGS } from '../constants/defaultCategories';
import type {
  AppSettings,
  Category,
  KeepBillsBackupPayload,
  Transaction,
} from '../types/models';
import { formatCents, getLocalTodayStr } from './money';

export function createBackupPayload(params: {
  transactions: Transaction[];
  categories: Category[];
  settings: AppSettings;
  now?: Date;
}): KeepBillsBackupPayload {
  return {
    app: 'KeepBills',
    version: 1,
    exportedAt: (params.now ?? new Date()).toISOString(),
    transactions: params.transactions,
    categories: params.categories,
    settings: params.settings,
  };
}

function isValidDateString(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function parseAndValidateBackupJson(rawText: string): KeepBillsBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('备份文件不是有效的 JSON 格式');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('备份文件格式不正确');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'KeepBills' || obj.version !== 1) {
    throw new Error('不受支持的备份版本或来源文件');
  }

  if (!Array.isArray(obj.transactions) || !Array.isArray(obj.categories)) {
    throw new Error('备份缺少账单或分类数据');
  }

  const validTransactions: Transaction[] = [];
  for (const item of obj.transactions) {
    if (!item || typeof item !== 'object') {
      throw new Error('账单记录格式损坏');
    }
    const tx = item as Record<string, unknown>;
    if (
      typeof tx.id !== 'string' ||
      (tx.type !== 'expense' && tx.type !== 'income') ||
      typeof tx.amountCents !== 'number' ||
      !Number.isInteger(tx.amountCents) ||
      tx.amountCents <= 0 ||
      typeof tx.categoryId !== 'string' ||
      !isValidDateString(tx.date)
    ) {
      throw new Error('存在无效的账单条目');
    }

    validTransactions.push({
      id: tx.id,
      type: tx.type,
      amountCents: tx.amountCents,
      categoryId: tx.categoryId,
      date: tx.date,
      note: typeof tx.note === 'string' ? tx.note : '',
      createdAt: typeof tx.createdAt === 'number' ? tx.createdAt : Date.now(),
      updatedAt: typeof tx.updatedAt === 'number' ? tx.updatedAt : Date.now(),
    });
  }

  const validCategories: Category[] = [];
  for (const item of obj.categories) {
    if (!item || typeof item !== 'object') {
      throw new Error('分类数据格式损坏');
    }
    const cat = item as Record<string, unknown>;
    if (
      typeof cat.id !== 'string' ||
      typeof cat.name !== 'string' ||
      (cat.type !== 'expense' && cat.type !== 'income')
    ) {
      throw new Error('存在无效的分类条目');
    }
    validCategories.push({
      id: cat.id,
      name: cat.name,
      type: cat.type,
      icon: (typeof cat.icon === 'string' ? cat.icon : 'sparkles') as Category['icon'],
      color: (typeof cat.color === 'string' ? cat.color : 'slate') as Category['color'],
      order: typeof cat.order === 'number' ? cat.order : 99,
      archived: Boolean(cat.archived),
    });
  }

  if (validCategories.length === 0) {
    throw new Error('备份中至少需要包含一个分类');
  }

  const rawSettings = (obj.settings && typeof obj.settings === 'object' ? obj.settings : {}) as Record<
    string,
    unknown
  >;

  const settings: AppSettings = {
    monthlyBudgetCents:
      typeof rawSettings.monthlyBudgetCents === 'number' && rawSettings.monthlyBudgetCents >= 0
        ? Math.round(rawSettings.monthlyBudgetCents)
        : DEFAULT_SETTINGS.monthlyBudgetCents,
    theme:
      rawSettings.theme === 'light' || rawSettings.theme === 'dark' || rawSettings.theme === 'system'
        ? rawSettings.theme
        : DEFAULT_SETTINGS.theme,
    autoOpenKeypad:
      typeof rawSettings.autoOpenKeypad === 'boolean'
        ? rawSettings.autoOpenKeypad
        : DEFAULT_SETTINGS.autoOpenKeypad,
    hideAmounts:
      typeof rawSettings.hideAmounts === 'boolean'
        ? rawSettings.hideAmounts
        : DEFAULT_SETTINGS.hideAmounts,
    lastBackupAt: typeof rawSettings.lastBackupAt === 'number' ? rawSettings.lastBackupAt : null,
  };

  return {
    app: 'KeepBills',
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    transactions: validTransactions,
    categories: validCategories,
    settings,
  };
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ');
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Generate UTF-8 BOM CSV string compatible with iOS Numbers & Excel.
 */
export function buildCsvReport(
  transactions: Transaction[],
  categoriesMap: Map<string, Category>
): string {
  const sorted = [...transactions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });

  const rows = ['日期,类型,分类,金额(元),备注'];
  for (const tx of sorted) {
    const catName = categoriesMap.get(tx.categoryId)?.name ?? '已删除分类';
    const typeLabel = tx.type === 'expense' ? '支出' : '收入';
    const amountStr = formatCents(tx.amountCents).replace(/,/g, '');
    rows.push(
      [
        escapeCsvCell(tx.date),
        escapeCsvCell(typeLabel),
        escapeCsvCell(catName),
        escapeCsvCell(amountStr),
        escapeCsvCell(tx.note),
      ].join(',')
    );
  }

  return `\uFEFF${rows.join('\n')}`;
}

export async function shareOrDownloadTextFile(params: {
  filename: string;
  content: string;
  mimeType: string;
}): Promise<'shared' | 'downloaded'> {
  const blob = new Blob([params.content], { type: params.mimeType });
  const file = new File([blob], params.filename, { type: params.mimeType });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        files: [file],
        title: params.filename,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('已取消分享导出');
      }
      // Fall through to anchor download if share fails for non-cancel reasons
    }
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = params.filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}

export function buildBackupFilename(ext: 'json' | 'csv', scopeLabel?: string): string {
  const today = getLocalTodayStr();
  const suffix = scopeLabel ? `-${scopeLabel}` : '';
  return `keepbills${suffix}-${today}.${ext}`;
}
