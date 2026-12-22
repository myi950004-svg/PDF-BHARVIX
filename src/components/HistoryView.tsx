import { useMemo, useState } from 'react';
import { Search, Trash2, ArrowUpRight } from 'lucide-react';
import { HistoryRecord } from '../types';
import { TOOL_CATEGORIES } from '../data/toolsCatalog';
import { formatBytes, formatRelativeDate } from '../utils/format';

interface Props {
  mode: 'history' | 'dashboard';
  history: HistoryRecord[];
  onClearHistory: () => void;
  onOpenTool: (toolId: string) => void;
}

export function HistoryView({ mode, history, onClearHistory, onOpenTool }: Props) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      if (catFilter !== 'all' && item.category !== catFilter) return false;
      if (!q) return true;
      return (
        item.toolName.toLowerCase().includes(q) ||
        item.inputFileName.toLowerCase().includes(q) ||
        item.outputFileName.toLowerCase().includes(q)
      );
    });
  }, [history, query, catFilter]);

  const stats = useMemo(() => {
    const totalInput = history.reduce((s, r) => s + r.inputSize, 0);
    const totalOutput = history.reduce((s, r) => s + r.outputSize, 0);
    const saved = Math.max(0, totalInput - totalOutput);
    const byCat = new Map<string, number>();
    history.forEach((r) => byCat.set(r.category, (byCat.get(r.category) || 0) + 1));
    const breakdown = TOOL_CATEGORIES.map((c) => ({ label: c.shortLabel, count: byCat.get(c.id) || 0 })).filter((x) => x.count > 0);
    const maxCount = Math.max(1, ...breakdown.map((b) => b.count));
    return { totalFiles: history.length, totalInput, totalOutput, saved, breakdown, maxCount };
  }, [history]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            {mode === 'dashboard' ? 'Workspace Overview' : 'Recent Files & History'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {mode === 'dashboard'
              ? 'Live usage metrics calculated strictly from your local browser history.'
              : 'All processed file records are stored only in your browser localStorage.'}
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear History
          </button>
        )}
      </div>

      {/* Real computed KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Operations completed', value: String(stats.totalFiles) },
          { label: 'Total input processed', value: formatBytes(stats.totalInput) },
          { label: 'Total output exported', value: formatBytes(stats.totalOutput) },
          { label: 'Net bytes reduced', value: formatBytes(stats.saved) },
        ].map((kpi) => (
          <div key={kpi.label} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="font-display text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Category Distribution Bar Chart */}
      {mode === 'dashboard' && stats.breakdown.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Usage by category</h2>
          <div className="space-y-2.5">
            {stats.breakdown.map((row) => (
              <div key={row.label} className="flex items-center gap-3 text-xs">
                <span className="w-24 text-slate-600 dark:text-slate-400 truncate">{row.label}</span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className="h-full bg-red-600 rounded-full" style={{ width: `${(row.count / stats.maxCount) * 100}%` }} />
                </div>
                <span className="w-8 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{row.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by file or tool name…"
            className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-9 px-3 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <option value="all">All categories</option>
          {TOOL_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>{c.label}</option>
          ))}
        </select>
      </div>

      {/* History Table */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">No processed files recorded yet</p>
          <p className="text-xs text-slate-500">Run any PDF, invoice, QR, or image tool and your local history will appear here.</p>
          <button
            type="button"
            onClick={() => onOpenTool('merge-pdf')}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
          >
            Try Merge PDF
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <th className="px-4 py-2.5 font-medium">Output File</th>
                <th className="px-4 py-2.5 font-medium">Tool</th>
                <th className="px-4 py-2.5 font-medium text-right">Input</th>
                <th className="px-4 py-2.5 font-medium text-right">Output</th>
                <th className="px-4 py-2.5 font-medium text-right">When</th>
                <th className="px-4 py-2.5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-2.5 font-medium text-slate-900 dark:text-white max-w-[240px] truncate">{item.outputFileName}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">{item.toolName}</td>
                  <td className="px-4 py-2.5 text-xs font-mono text-right tabular-nums text-slate-500 whitespace-nowrap">{formatBytes(item.inputSize)}</td>
                  <td className="px-4 py-2.5 text-xs font-mono text-right tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">{formatBytes(item.outputSize)}</td>
                  <td className="px-4 py-2.5 text-xs text-right tabular-nums text-slate-400 whitespace-nowrap">{formatRelativeDate(item.createdAt)}</td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onOpenTool(item.toolId)}
                      className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-0.5"
                    >
                      Open <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
