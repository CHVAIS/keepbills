import { useEffect, useRef, useState } from 'react';
import { BottomDock, type ActiveTab } from './components/BottomDock';
import { KeypadSheet } from './components/KeypadSheet';
import { LedgerView } from './components/LedgerView';
import { SettingsSheet } from './components/SettingsSheet';
import { StatsView } from './components/StatsView';
import { useKeepBillsStore } from './hooks/useKeepBillsStore';
import type { Transaction } from './types/models';

export default function App() {
  const store = useKeepBillsStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('ledger');
  const [keypadOpen, setKeypadOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const initialOpenedRef = useRef(false);

  // Open keypad automatically once on launch if enabled in settings
  useEffect(() => {
    if (!store.ready || initialOpenedRef.current) return;
    initialOpenedRef.current = true;
    if (store.settings.autoOpenKeypad) {
      setKeypadOpen(true);
    }
  }, [store.ready, store.settings.autoOpenKeypad]);

  const handleOpenNewKeypad = () => {
    setEditingTx(null);
    setKeypadOpen(true);
  };

  const handleEditTransaction = (tx: Transaction) => {
    setEditingTx(tx);
    setKeypadOpen(true);
  };

  const handleCloseKeypad = () => {
    setKeypadOpen(false);
    setEditingTx(null);
  };

  if (!store.ready) {
    return (
      <main className="kb-backdrop flex min-h-dvh items-center justify-center px-6">
        <p className="text-[15px] font-medium text-[var(--kb-text-muted)]">正在载入账本...</p>
      </main>
    );
  }

  return (
    <div className="kb-backdrop min-h-dvh w-full">
      <main className="min-h-dvh">
        {activeTab === 'ledger' ? (
          <LedgerView
            yearMonth={store.selectedYearMonth}
            onChangeYearMonth={store.setSelectedYearMonth}
            summary={store.monthlySummary}
            categoriesMap={store.categoriesMap}
            hideAmounts={store.settings.hideAmounts}
            onToggleHideAmounts={() =>
              void store.updateSettings({ hideAmounts: !store.settings.hideAmounts })
            }
            onOpenSettings={() => setSettingsOpen(true)}
            onEditTransaction={handleEditTransaction}
            onOpenNewKeypad={handleOpenNewKeypad}
          />
        ) : (
          <StatsView
            yearMonth={store.selectedYearMonth}
            onChangeYearMonth={store.setSelectedYearMonth}
            selectedYear={store.selectedYear}
            onChangeYear={store.setSelectedYear}
            monthlySummary={store.monthlySummary}
            annualSummary={store.annualSummary}
            hideAmounts={store.settings.hideAmounts}
            onJumpToMonthLedger={(ym) => {
              store.setSelectedYearMonth(ym);
              setActiveTab('ledger');
            }}
          />
        )}
      </main>

      <BottomDock
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenKeypad={handleOpenNewKeypad}
      />

      <KeypadSheet
        open={keypadOpen}
        editingTransaction={editingTx}
        expenseCategories={store.activeExpenseCategories}
        incomeCategories={store.activeIncomeCategories}
        onClose={handleCloseKeypad}
        onSave={store.addOrUpdateTransaction}
        onDelete={store.deleteTransaction}
      />

      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={store.settings}
        categories={store.categories}
        selectedYear={store.selectedYear}
        selectedYearMonth={store.selectedYearMonth}
        onUpdateSettings={store.updateSettings}
        onSetTheme={store.setTheme}
        onUpsertCategory={store.upsertCategory}
        onRemoveCategory={store.removeCategory}
        onExportJson={store.exportJsonBackup}
        onExportCsv={store.exportCsv}
        onImportJson={store.importJsonBackup}
      />
    </div>
  );
}
