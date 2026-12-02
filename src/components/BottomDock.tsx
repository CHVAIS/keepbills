import { BarChart3, ListOrdered, Plus } from 'lucide-react';

export type ActiveTab = 'ledger' | 'stats';

interface BottomDockProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenKeypad: () => void;
}

export function BottomDock({ activeTab, onSelectTab, onOpenKeypad }: BottomDockProps) {
  return (
    <nav
      aria-label="主导航"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 kb-safe-bottom"
    >
      <div className="pointer-events-auto kb-glass-elevated flex w-full max-w-[390px] items-center justify-between rounded-[28px] px-3 py-1.5">
        <button
          type="button"
          onClick={() => onSelectTab('ledger')}
          className={`kb-transition flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 text-[13px] font-medium ${
            activeTab === 'ledger'
              ? 'bg-black/[0.06] text-[var(--kb-accent)] dark:bg-white/[0.10]'
              : 'text-[var(--kb-text-muted)]'
          }`}
        >
          <ListOrdered className="h-5 w-5" />
          <span>明细</span>
        </button>

        <button
          type="button"
          onClick={onOpenKeypad}
          aria-label="记一笔"
          className="kb-transition mx-2 flex h-12 items-center justify-center gap-1.5 rounded-[22px] bg-[var(--kb-accent)] px-6 text-[15px] font-semibold text-white shadow-[0_8px_20px_rgba(10,132,255,0.35)] active:scale-95"
        >
          <Plus className="h-5 w-5 stroke-[2.5]" />
          <span>记账</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('stats')}
          className={`kb-transition flex flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] py-1.5 text-[13px] font-medium ${
            activeTab === 'stats'
              ? 'bg-black/[0.06] text-[var(--kb-accent)] dark:bg-white/[0.10]'
              : 'text-[var(--kb-text-muted)]'
          }`}
        >
          <BarChart3 className="h-5 w-5" />
          <span>统计</span>
        </button>
      </div>
    </nav>
  );
}
