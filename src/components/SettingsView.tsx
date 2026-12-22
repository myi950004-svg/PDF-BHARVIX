import { useState } from 'react';
import { Download, Upload, Trash2 } from 'lucide-react';
import { AppSettings, LanguageCode } from '../types';
import { downloadText, formatBytes } from '../utils/format';
import { exportAllDataJson, getLocalStorageUsageBytes, importAllDataJson } from '../utils/storage';

interface Props {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClearHistory: () => void;
  onReloadAll: () => void;
}

export function SettingsView({ settings, onUpdate, onClearHistory, onReloadAll }: Props) {
  const [notice, setNotice] = useState<string | null>(null);
  const usedBytes = getLocalStorageUsageBytes();

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = importAllDataJson(text);
    if (ok) {
      setNotice('Backup restored successfully.');
      onReloadAll();
    } else {
      setNotice('Invalid backup JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Settings & Privacy</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Configure appearance, defaults, language preferences, and local browser storage.
        </p>
      </div>

      {/* Appearance & Defaults */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Theme
            <select
              value={settings.theme}
              onChange={(e) => onUpdate({ theme: e.target.value as 'light' | 'dark' })}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="light">Light mode</option>
              <option value="dark">Dark mode</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Interface Language
            <select
              value={settings.language}
              onChange={(e) => onUpdate({ language: e.target.value as LanguageCode })}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="en">English</option>
              <option value="hi-en">Hinglish (Hindi + English)</option>
              <option value="de">Deutsch</option>
              <option value="es">Español</option>
              <option value="fr">Français</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Default Page Size
            <select
              value={settings.defaultPageSize}
              onChange={(e) => onUpdate({ defaultPageSize: e.target.value as AppSettings['defaultPageSize'] })}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="Letter">Letter (216 × 279 mm)</option>
              <option value="Legal">Legal (216 × 356 mm)</option>
              <option value="A3">A3 (297 × 420 mm)</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Default Compression Quality ({Math.round(settings.defaultQuality * 100)}%)
            <input
              type="range"
              min={0.35}
              max={0.95}
              step={0.05}
              value={settings.defaultQuality}
              onChange={(e) => onUpdate({ defaultQuality: Number(e.target.value) })}
              className="w-full accent-red-600 mt-2"
            />
          </label>
        </div>

        <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
          <label className="flex items-center gap-2.5 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={settings.autoRecordHistory}
              onChange={(e) => onUpdate({ autoRecordHistory: e.target.checked })}
              className="accent-red-600"
            />
            Record completed tool operations in local history
          </label>
          <p className="text-xs text-slate-500">
            Processing mode: <strong className="text-slate-700 dark:text-slate-200">Offline / Client-side</strong>. Uploaded PDFs, images, and XML invoices are never transmitted to any external server and are discarded from memory when you close the tab.
          </p>
        </div>
      </div>

      {/* Storage & Backup */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Storage & Backup</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              Local browser storage used: {formatBytes(usedBytes)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              downloadText(exportAllDataJson(), `docubox_backup_${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
              setNotice('Backup JSON downloaded.');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Backup Data (JSON)
          </button>

          <label className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Restore Backup
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => {
              onClearHistory();
              setNotice('File history cleared.');
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear History
          </button>
        </div>

        {notice && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{notice}</p>}
      </div>
    </div>
  );
}
