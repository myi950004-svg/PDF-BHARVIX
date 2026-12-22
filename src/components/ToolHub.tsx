import { useMemo, useRef, useState } from 'react';
import { Search, Star, Upload, ArrowUpRight, X } from 'lucide-react';
import { AppView, HistoryRecord, LanguageCode, ToolCategoryId, ToolItem } from '../types';
import { TOOL_CATEGORIES, TOOLS_CATALOG } from '../data/toolsCatalog';
import { ToolIcon } from './ToolIcon';
import { detectFileCategory, formatBytes, formatRelativeDate } from '../utils/format';
import { getUiStrings } from '../utils/i18n';

interface ToolHubProps {
  category: ToolCategoryId | 'all';
  onCategoryChange: (cat: ToolCategoryId | 'all') => void;
  onSelectTool: (toolId: string, preloadFiles?: File[]) => void;
  onNavigate: (view: AppView) => void;
  favorites: string[];
  onToggleFavorite: (toolId: string) => void;
  history: HistoryRecord[];
  language?: LanguageCode;
}

export function ToolHub({
  category,
  onCategoryChange,
  onSelectTool,
  onNavigate,
  favorites,
  onToggleFavorite,
  history,
  language = 'en',
}: ToolHubProps) {
  const t = getUiStrings(language);
  const [query, setQuery] = useState('');
  const [quickDragging, setQuickDragging] = useState(false);
  const [droppedSuggestion, setDroppedSuggestion] = useState<{ files: File[]; kind: string; toolIds: string[] } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS_CATALOG.filter((t) => {
      if (category !== 'all' && t.category !== category) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.features.some((f) => f.toLowerCase().includes(q)) ||
        String(t.number) === q
      );
    });
  }, [category, query]);

  const groupedTools = useMemo(() => {
    const map = new Map<ToolCategoryId, ToolItem[]>();
    for (const tool of filteredTools) {
      const list = map.get(tool.category) || [];
      list.push(tool);
      map.set(tool.category, list);
    }
    return TOOL_CATEGORIES.filter((c) => map.has(c.id)).map((c) => ({
      meta: c,
      tools: map.get(c.id)!,
    }));
  }, [filteredTools]);

  const popularTools = useMemo(
    () => TOOLS_CATALOG.filter((t) => favorites.includes(t.id)).slice(0, 6),
    [favorites]
  );

  const handleQuickFiles = (files: FileList | null) => {
    if (!files || !files.length) return;
    const arr = Array.from(files);
    const kind = detectFileCategory(arr[0]);
    let toolIds = ['merge-pdf', 'compress-pdf', 'split-pdf', 'pdf-to-jpg', 'edit-pdf', 'sign-pdf'];
    if (kind === 'Image') toolIds = ['images-to-pdf', 'compress-images', 'png-to-jpg', 'jpg-to-png', 'photo-collage', 'straighten-scans'];
    else if (kind === 'Word Document') toolIds = ['word-to-pdf', 'docx-to-pdf', 'convert-to-pdf'];
    else if (kind === 'Spreadsheet') toolIds = ['excel-to-pdf', 'xlsx-to-pdf', 'convert-to-pdf'];
    else if (kind === 'XML / E-Invoice') toolIds = ['xml-to-pdf-invoice', 'validate-einvoice'];
    else if (kind === 'Presentation') toolIds = ['powerpoint-to-pdf', 'pptx-to-pdf', 'convert-to-pdf'];
    else if (kind === 'Text / Markup') toolIds = ['markdown-to-pdf', 'text-to-pdf', 'convert-to-pdf'];
    setDroppedSuggestion({ files: arr, kind, toolIds });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header & Search */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {category === 'all'
                ? t.hubTitle
                : TOOL_CATEGORIES.find((c) => c.id === category)?.label}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
              {category === 'all'
                ? t.hubSubtitle
                : TOOL_CATEGORIES.find((c) => c.id === category)?.description}
            </p>
          </div>

          <div className="relative w-full md:w-80 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-10 pl-9 pr-8 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-600/30 focus:border-red-600"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Smart Quick Drop Bar */}
        {category === 'all' && !query && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setQuickDragging(true);
            }}
            onDragLeave={() => setQuickDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setQuickDragging(false);
              handleQuickFiles(e.dataTransfer.files);
            }}
            className={`rounded-xl border border-dashed px-5 py-4 transition-colors ${
              quickDragging
                ? 'border-red-600 bg-red-50/70 dark:bg-red-950/20'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                handleQuickFiles(e.target.files);
                e.target.value = '';
              }}
            />
            {!droppedSuggestion ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.quickLauncher}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.quickLauncherHint}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  {t.chooseFiles}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Detected {droppedSuggestion.kind} · {droppedSuggestion.files.length} file(s) ·{' '}
                    <span className="font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                      {formatBytes(droppedSuggestion.files.reduce((s, f) => s + f.size, 0))}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setDroppedSuggestion(null)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    Clear
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {droppedSuggestion.toolIds.map((id) => {
                    const tool = TOOLS_CATALOG.find((t) => t.id === id);
                    if (!tool) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          onSelectTool(id, droppedSuggestion.files);
                          setDroppedSuggestion(null);
                        }}
                        className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap"
                      >
                        <ToolIcon iconKey={tool.iconKey} className="w-3.5 h-3.5" />
                        {tool.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Interactive Category Segmented Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              category === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
            }`}
          >
            All ({TOOLS_CATALOG.length})
          </button>
          {TOOL_CATEGORIES.map((c) => {
            const count = TOOLS_CATALOG.filter((t) => t.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onCategoryChange(c.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  category === c.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800'
                }`}
              >
                {c.shortLabel} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Pinned / Favorite Quick Strip */}
      {category === 'all' && !query && popularTools.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.pinnedTools}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">Star any tool to pin it here</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {popularTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className="group text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-red-500/50 dark:hover:border-red-500/50 transition-colors flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <ToolIcon iconKey={tool.iconKey} className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tool.name}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-600 transition-colors shrink-0" />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{tool.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Categorized Complete Directory */}
      {groupedTools.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No tools matched &ldquo;{query}&rdquo;</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try searching by action like merge, split, OCR, invoice, QR, or JPG.</p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-4 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900"
          >
            Reset search
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedTools.map(({ meta, tools }) => (
            <section key={meta.id} className="space-y-3">
              <div className="flex items-baseline justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-2">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">{meta.label}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{meta.description}</p>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                  {tools.length} tools
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {tools.map((tool) => {
                  const isFav = favorites.includes(tool.id);
                  return (
                    <div
                      key={tool.id}
                      className="group relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors p-4 flex flex-col gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectTool(tool.id)}
                          className="flex items-start gap-3 text-left min-w-0 flex-1"
                        >
                          <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 group-hover:bg-red-50 dark:group-hover:bg-red-950/40 group-hover:text-red-600 dark:group-hover:text-red-400 flex items-center justify-center shrink-0 transition-colors">
                            <ToolIcon iconKey={tool.iconKey} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{tool.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{tool.description}</p>
                          </div>
                        </button>
                        <button
                          type="button"
                          aria-label={isFav ? `Unpin ${tool.name}` : `Pin ${tool.name}`}
                          onClick={() => onToggleFavorite(tool.id)}
                          className={`p-1 rounded transition-colors shrink-0 ${
                            isFav
                              ? 'text-amber-500'
                              : 'text-slate-300 dark:text-slate-700 hover:text-amber-500'
                          }`}
                        >
                          <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectTool(tool.id)}
                        className="text-left text-[11px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800/80 truncate"
                      >
                        <span className="tabular-nums font-mono">{String(tool.number).padStart(2, '0')}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        {tool.features.join(' · ')}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Recent Activity Peek */}
      {category === 'all' && !query && history.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{t.recentActivity}</h2>
            <button
              type="button"
              onClick={() => onNavigate({ type: 'history' })}
              className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
            >
              {t.viewFullHistory}
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {history.slice(0, 5).map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white truncate max-w-[220px]">{item.outputFileName}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{item.toolName}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 text-right tabular-nums whitespace-nowrap">{formatBytes(item.outputSize)}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-400 text-right tabular-nums whitespace-nowrap">{formatRelativeDate(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
