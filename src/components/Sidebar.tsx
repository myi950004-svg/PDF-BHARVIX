import {
  LayoutGrid,
  History,
  BarChart3,
  Settings,
  HelpCircle,
  X,
  FilePlus,
  Receipt,
  FilePen,
  Scissors,
  Minimize2,
  Shield,
  Eye,
  FileUp,
  FileDown,
  Image as ImageIcon,
  Monitor,
} from 'lucide-react';
import { AppView, LanguageCode, ToolCategoryId } from '../types';
import { TOOL_CATEGORIES, TOOLS_CATALOG } from '../data/toolsCatalog';
import { getUiStrings } from '../utils/i18n';

interface SidebarProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  openMobile: boolean;
  onCloseMobile: () => void;
  historyCount: number;
  language?: LanguageCode;
}

const CAT_ICONS: Record<ToolCategoryId, typeof LayoutGrid> = {
  create: FilePlus,
  invoice: Receipt,
  edit: FilePen,
  organize: Scissors,
  optimize: Minimize2,
  security: Shield,
  view: Eye,
  'to-pdf': FileUp,
  'from-pdf': FileDown,
  images: ImageIcon,
  desktop: Monitor,
};

export function Sidebar({ view, onNavigate, openMobile, onCloseMobile, historyCount, language = 'en' }: SidebarProps) {
  const t = getUiStrings(language);
  const isActiveHub = (cat: ToolCategoryId | 'all') => view.type === 'hub' && view.category === cat;

  const navClick = (next: AppView) => {
    onNavigate(next);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Brand mark — single clean wordmark */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => navClick({ type: 'hub', category: 'all' })}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <span className="w-6 h-6 rounded-md bg-red-600 text-white text-xs font-bold flex items-center justify-center">D</span>
          <span>DocuBox PDF</span>
        </button>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable categories */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-0.5">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">{t.workspace}</p>
          <button
            type="button"
            onClick={() => navClick({ type: 'hub', category: 'all' })}
            className={`w-full flex items-center justify-between px-2.5 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
              isActiveHub('all')
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <LayoutGrid className="w-4 h-4 shrink-0" />
              {t.allTools}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">{TOOLS_CATALOG.length}</span>
          </button>
          <button
            type="button"
            onClick={() => navClick({ type: 'dashboard' })}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
              view.type === 'dashboard'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            {t.overview}
          </button>
          <button
            type="button"
            onClick={() => navClick({ type: 'history' })}
            className={`w-full flex items-center justify-between px-2.5 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
              view.type === 'history'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <History className="w-4 h-4 shrink-0" />
              {t.recentHistory}
            </span>
            <span className="text-xs text-slate-400 tabular-nums">{historyCount}</span>
          </button>
        </div>

        <div className="space-y-0.5">
          <p className="px-2.5 pb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">{t.toolCategories}</p>
          {TOOL_CATEGORIES.map((cat) => {
            const Icon = CAT_ICONS[cat.id];
            const count = TOOLS_CATALOG.filter((t) => t.category === cat.id).length;
            const active = isActiveHub(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navClick({ type: 'hub', category: cat.id })}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 text-sm rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{cat.shortLabel}</span>
                </span>
                <span className="text-xs text-slate-400 tabular-nums shrink-0">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-0.5 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => navClick({ type: 'settings' })}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
              view.type === 'settings'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            {t.settingsPrivacy}
          </button>
          <button
            type="button"
            onClick={() => navClick({ type: 'help' })}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
              view.type === 'help'
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            {t.helpShortcuts}
          </button>
        </div>
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0">{content}</aside>
      {/* Mobile drawer */}
      {openMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40" onClick={onCloseMobile} />
          <aside className="relative w-64 max-w-[82vw] h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
}
