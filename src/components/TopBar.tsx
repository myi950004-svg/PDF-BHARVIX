import { Menu, Sun, Moon, ChevronRight } from 'lucide-react';
import { AppView, LanguageCode } from '../types';
import { getCategoryMeta, getToolById } from '../data/toolsCatalog';
import { getUiStrings } from '../utils/i18n';

interface TopBarProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  onOpenMobile: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  language?: LanguageCode;
}

export function TopBar({ view, onNavigate, onOpenMobile, theme, onToggleTheme, language = 'en' }: TopBarProps) {
  const t = getUiStrings(language);
  let sectionLabel = 'All Tools';
  let leafLabel: string | null = null;
  let parentCategory: AppView | null = null;

  if (view.type === 'hub' && view.category !== 'all') {
    sectionLabel = getCategoryMeta(view.category)?.label || 'Tools';
  } else if (view.type === 'tool') {
    const tool = getToolById(view.toolId);
    if (tool) {
      const cat = getCategoryMeta(tool.category);
      sectionLabel = cat?.shortLabel || 'Tools';
      leafLabel = tool.name;
      parentCategory = { type: 'hub', category: tool.category };
    }
  } else if (view.type === 'history') {
    sectionLabel = 'Recent & History';
  } else if (view.type === 'dashboard') {
    sectionLabel = 'Overview';
  } else if (view.type === 'settings') {
    sectionLabel = 'Settings & Privacy';
  } else if (view.type === 'help') {
    sectionLabel = 'Help & Shortcuts';
  }

  return (
    <header className="h-14 sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between gap-4">
      {/* Left: mobile menu trigger + breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          aria-label="Open menu"
          onClick={onOpenMobile}
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
          <button
            type="button"
            onClick={() => onNavigate({ type: 'hub', category: 'all' })}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            DocuBox
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          {parentCategory && leafLabel ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate(parentCategory!)}
                className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {sectionLabel}
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-semibold text-slate-900 dark:text-white truncate">{leafLabel}</span>
            </>
          ) : (
            <span className="font-semibold text-slate-900 dark:text-white truncate">{sectionLabel}</span>
          )}
        </nav>
      </div>

      {/* Right: theme toggle + primary action */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => onNavigate({ type: 'tool', toolId: 'view-pdf' })}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
        >
          {t.openPdf}
        </button>
      </div>
    </header>
  );
}
