import type { NavItem, NavTabId } from './NavConfig';

interface MobileTabBarProps {
  items: NavItem[];
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
}

/** Barre d'onglets mobile (bas d'écran), limitée aux entrées mobilePrimary. */
export function MobileTabBar({ items, activeTab, onSelectTab }: MobileTabBarProps) {
  return (
  <nav
    aria-label="Navigation mobile"
    className="lg:hidden fixed bottom-0 inset-x-0 z-40 flex items-center justify-around h-16 pb-safe border-t border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#0D131F]/95 backdrop-blur-md"
  >
    {items.map((item) => {
      const Icon = item.icon;
      const active = activeTab === item.id;
      return (
        <button
          key={item.id}
          type="button"
          onClick={() => onSelectTab(item.id)}
          className={`flex-1 flex flex-col items-center justify-center gap-0.5 min-h-[44px] cursor-pointer transition-colors ${
            active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.8} />
          <span className="text-[10px] font-medium whitespace-nowrap">
            {item.shortLabel}
          </span>
        </button>
      );
    })}
  </nav>
  );
}
