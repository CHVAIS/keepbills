import {
  Check,
  Download,
  FileSpreadsheet,
  Plus,
  Smartphone,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  CATEGORY_COLOR_POOL,
  CATEGORY_ICON_POOL,
} from '../constants/defaultCategories';
import { centsToInputString, parseDecimalToCents } from '../lib/money';
import type {
  AppSettings,
  Category,
  CategoryColorKey,
  CategoryIconKey,
  ThemePreference,
  TransactionType,
} from '../types/models';
import { CategoryIcon } from './CategoryIcon';

interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  categories: Category[];
  selectedYear: number;
  selectedYearMonth: string;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  onSetTheme: (theme: ThemePreference) => Promise<void>;
  onUpsertCategory: (input: {
    id?: string;
    name: string;
    type: TransactionType;
    icon: CategoryIconKey;
    color: CategoryColorKey;
  }) => Promise<unknown>;
  onRemoveCategory: (id: string) => Promise<'archived' | 'deleted'>;
  onExportJson: () => Promise<{ result: string; filename: string }>;
  onExportCsv: (scope: 'all' | 'year' | 'month') => Promise<{ result: string; filename: string; count: number }>;
  onImportJson: (
    rawText: string,
    mode: 'merge' | 'replace'
  ) => Promise<{ mode: string; addedTransactions: number; totalTransactions: number }>;
}

export function SettingsSheet({
  open,
  onClose,
  settings,
  categories,
  selectedYear,
  selectedYearMonth,
  onUpdateSettings,
  onSetTheme,
  onUpsertCategory,
  onRemoveCategory,
  onExportJson,
  onExportCsv,
  onImportJson,
}: SettingsSheetProps) {
  const [budgetInput, setBudgetInput] = useState(() =>
    settings.monthlyBudgetCents > 0 ? centsToInputString(settings.monthlyBudgetCents) : ''
  );
  const [catType, setCatType] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState<CategoryIconKey>('coffee');
  const [newCatColor, setNewCatColor] = useState<CategoryColorKey>('orange');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setBudgetInput(
      settings.monthlyBudgetCents > 0 ? centsToInputString(settings.monthlyBudgetCents) : ''
    );
    setFeedback(null);
  }, [open, settings.monthlyBudgetCents]);

  if (!open) return null;

  const activeCats = categories
    .filter((c) => c.type === catType && !c.archived)
    .sort((a, b) => a.order - b.order);

  const showToast = (kind: 'ok' | 'err', text: string) => {
    setFeedback({ kind, text });
  };

  const handleSaveBudget = async () => {
    const trimmed = budgetInput.trim();
    if (!trimmed) {
      await onUpdateSettings({ monthlyBudgetCents: 0 });
      showToast('ok', '已清除月度预算限制');
      return;
    }
    const cents = parseDecimalToCents(trimmed);
    if (!cents) {
      showToast('err', '请输入有效的正数预算金额');
      return;
    }
    await onUpdateSettings({ monthlyBudgetCents: cents });
    showToast('ok', '月度预算已保存');
  };

  const handleAddCategory = async () => {
    try {
      await onUpsertCategory({
        name: newCatName,
        type: catType,
        icon: newCatIcon,
        color: newCatColor,
      });
      setNewCatName('');
      showToast('ok', '新分类已添加');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : '添加失败');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    try {
      const mode = await onRemoveCategory(id);
      showToast(
        'ok',
        mode === 'archived'
          ? '该分类有历史账单，已安全归档（不影响旧统计）'
          : '分类已删除'
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : '无法删除');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = await onImportJson(text, importMode);
      showToast(
        'ok',
        importMode === 'merge'
          ? `合并完成：新增 ${res.addedTransactions} 笔，现有共 ${res.totalTransactions} 笔`
          : `全量恢复完成：共 ${res.totalTransactions} 笔账单`
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : '导入失败');
    }
  };

  const lastBackupText = settings.lastBackupAt
    ? new Date(settings.lastBackupAt).toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '尚未备份';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[3px] dark:bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-label="设置与本地备份"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kb-glass-elevated flex max-h-[88dvh] w-full max-w-[430px] flex-col rounded-t-[32px]">
        <div className="flex items-center justify-between border-b border-[var(--kb-border)] px-5 py-4">
          <h2 className="text-[17px] font-semibold">设置与本地备份</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--kb-text-muted)] hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4 kb-safe-bottom">
          {feedback ? (
            <div
              role="status"
              className={`rounded-2xl px-4 py-2.5 text-[15px] font-medium ${
                feedback.kind === 'ok'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              {feedback.text}
            </div>
          ) : null}

          {/* Monthly Budget */}
          <section className="space-y-2.5">
            <h3 className="text-[15px] font-semibold text-[var(--kb-text)]">月度总预算</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                inputMode="decimal"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="例如 4000（留空不设上限）"
                className="kb-glass-subtle min-w-0 flex-1 rounded-2xl px-3.5 py-2.5 text-[16px] text-[var(--kb-text)] placeholder:text-[var(--kb-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--kb-accent)]"
              />
              <button
                type="button"
                onClick={() => void handleSaveBudget()}
                className="kb-transition inline-flex shrink-0 items-center gap-1 rounded-2xl bg-[var(--kb-accent)] px-4 py-2.5 text-[15px] font-semibold text-white active:scale-95"
              >
                <Check className="h-4 w-4" />
                <span>保存</span>
              </button>
            </div>
          </section>

          {/* Preferences */}
          <section className="space-y-3 border-t border-[var(--kb-border)] pt-4">
            <h3 className="text-[15px] font-semibold text-[var(--kb-text)]">外观与启动习惯</h3>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] text-[var(--kb-text)]">界面外观</span>
              <div className="kb-glass-subtle inline-flex rounded-full p-1">
                {(
                  [
                    { key: 'system', label: '跟随系统' },
                    { key: 'light', label: '浅色' },
                    { key: 'dark', label: '深色' },
                  ] as { key: ThemePreference; label: string }[]
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => void onSetTheme(item.key)}
                    className={`kb-transition rounded-full px-3 py-1 text-[13px] font-medium ${
                      settings.theme === item.key
                        ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                        : 'text-[var(--kb-text-muted)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[15px] text-[var(--kb-text)]">打开直接弹出记账键盘</p>
                <p className="text-[13px] text-[var(--kb-text-muted)]">
                  关闭后默认先看本月明细
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoOpenKeypad}
                onClick={() =>
                  void onUpdateSettings({ autoOpenKeypad: !settings.autoOpenKeypad })
                }
                className={`kb-transition relative h-8 w-14 shrink-0 rounded-full p-1 ${
                  settings.autoOpenKeypad
                    ? 'bg-[var(--kb-accent)]'
                    : 'bg-black/15 dark:bg-white/20'
                }`}
              >
                <span
                  className={`kb-transition block h-6 w-6 rounded-full bg-white shadow-sm ${
                    settings.autoOpenKeypad ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </section>

          {/* Backup & Export */}
          <section className="space-y-3 border-t border-[var(--kb-border)] pt-4">
            <div className="flex items-baseline justify-between">
              <h3 className="text-[15px] font-semibold text-[var(--kb-text)]">
                本地数据与 iCloud 文件备份
              </h3>
              <span className="text-[13px] text-[var(--kb-text-muted)]">
                上次：{lastBackupText}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  void onExportJson()
                    .then((res) =>
                      showToast(
                        'ok',
                        res.result === 'shared'
                          ? '已在系统菜单导出，可选「存储到“文件”」进 iCloud'
                          : `已下载备份 ${res.filename}`
                      )
                    )
                    .catch((e) => showToast('err', e instanceof Error ? e.message : '导出取消'));
                }}
                className="kb-glass-subtle kb-transition flex items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-[15px] font-medium text-[var(--kb-text)] active:scale-95"
              >
                <Download className="h-4 w-4 text-[var(--kb-accent)]" />
                <span>导出 JSON 备份</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="kb-glass-subtle kb-transition flex items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-[15px] font-medium text-[var(--kb-text)] active:scale-95"
              >
                <Upload className="h-4 w-4 text-[var(--kb-accent)]" />
                <span>导入恢复 JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--kb-text-muted)]">
              <span>导入策略</span>
              <div className="kb-glass-subtle inline-flex rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`rounded-full px-3 py-1 text-[13px] font-medium ${
                    importMode === 'merge'
                      ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                      : 'text-[var(--kb-text-muted)]'
                  }`}
                >
                  合并去重
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`rounded-full px-3 py-1 text-[13px] font-medium ${
                    importMode === 'replace'
                      ? 'bg-white text-rose-500 shadow-sm dark:bg-white/15'
                      : 'text-[var(--kb-text-muted)]'
                  }`}
                >
                  覆盖现有
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { scope: 'month', label: `CSV (${selectedYearMonth.slice(5)}月)` },
                  { scope: 'year', label: `CSV (${selectedYear}年)` },
                  { scope: 'all', label: 'CSV (全部)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.scope}
                  type="button"
                  onClick={() => {
                    void onExportCsv(item.scope)
                      .then((r) => showToast('ok', `已导出 ${r.count} 笔账单至 ${r.filename}`))
                      .catch((e) => showToast('err', e instanceof Error ? e.message : '导出失败'));
                  }}
                  className="kb-glass-subtle kb-transition flex items-center justify-center gap-1 rounded-2xl px-2 py-2.5 text-[13px] font-medium text-[var(--kb-text)] active:scale-95"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--kb-income)]" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Category management */}
          <section className="space-y-3 border-t border-[var(--kb-border)] pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-[var(--kb-text)]">分类管理</h3>
              <div className="kb-glass-subtle inline-flex rounded-full p-0.5">
                <button
                  type="button"
                  onClick={() => setCatType('expense')}
                  className={`rounded-full px-3 py-1 text-[13px] font-medium ${
                    catType === 'expense'
                      ? 'bg-white text-[var(--kb-text)] shadow-sm dark:bg-white/15'
                      : 'text-[var(--kb-text-muted)]'
                  }`}
                >
                  支出类
                </button>
                <button
                  type="button"
                  onClick={() => setCatType('income')}
                  className={`rounded-full px-3 py-1 text-[13px] font-medium ${
                    catType === 'income'
                      ? 'bg-white text-[var(--kb-income)] shadow-sm dark:bg-white/15'
                      : 'text-[var(--kb-text-muted)]'
                  }`}
                >
                  收入类
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {activeCats.map((cat) => (
                <div
                  key={cat.id}
                  className="kb-glass-subtle inline-flex items-center gap-2 rounded-2xl py-1.5 pl-2 pr-2.5 text-[13px]"
                >
                  <CategoryIcon icon={cat.icon} color={cat.color} size="sm" />
                  <span className="font-medium text-[var(--kb-text)]">{cat.name}</span>
                  {activeCats.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteCategory(cat.id)}
                      aria-label={`删除分类 ${cat.name}`}
                      className="text-[var(--kb-text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-2xl border border-[var(--kb-border)] p-3">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="新增分类名称（如：宠物、咖啡）"
                  maxLength={10}
                  className="kb-glass-subtle min-w-0 flex-1 rounded-xl px-3 py-2 text-[16px] text-[var(--kb-text)] placeholder:text-[var(--kb-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--kb-accent)]"
                />
                <button
                  type="button"
                  onClick={() => void handleAddCategory()}
                  className="kb-transition inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--kb-accent)] px-3.5 py-2 text-[15px] font-medium text-white active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  <span>添加</span>
                </button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar">
                {CATEGORY_ICON_POOL.map((ic) => (
                  <button
                    key={ic.key}
                    type="button"
                    onClick={() => setNewCatIcon(ic.key)}
                    aria-label={ic.label}
                    className={`shrink-0 rounded-xl p-1 ${
                      newCatIcon === ic.key ? 'ring-2 ring-[var(--kb-accent)]' : 'opacity-70'
                    }`}
                  >
                    <CategoryIcon icon={ic.key} color={newCatColor} size="sm" />
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
                {CATEGORY_COLOR_POOL.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setNewCatColor(c.key)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] ${
                      newCatColor === c.key
                        ? 'bg-[var(--kb-accent)] text-white'
                        : 'kb-glass-subtle text-[var(--kb-text-muted)]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* iPhone 13 Pro Home Screen & Shortcuts guide */}
          <section className="space-y-2 border-t border-[var(--kb-border)] pt-4">
            <div className="flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-[var(--kb-accent)]" />
              <h3 className="text-[15px] font-semibold text-[var(--kb-text)]">
                iPhone 13 Pro 全屏与快捷指令用法
              </h3>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--kb-text-muted)]">
              在 Safari 打开部署地址，点底部「分享 → 添加到主屏幕」即可全屏离线秒开，所有账单只保存在本机。配合系统「快捷指令」新建「打开 App → KeepBills」，即可绑到锁屏小组件、控制中心或「辅助功能 → 轻点背面」两下秒记账。
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
