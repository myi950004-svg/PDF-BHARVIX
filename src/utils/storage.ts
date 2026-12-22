import { AppSettings, HistoryRecord, InvoiceData } from '../types';

const HISTORY_KEY = 'docubox_history_v1';
const SETTINGS_KEY = 'docubox_settings_v1';
const INVOICES_KEY = 'docubox_invoices_v1';
const FAVORITES_KEY = 'docubox_favorites_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  language: 'en',
  defaultPageSize: 'A4',
  defaultQuality: 0.82,
  autoRecordHistory: true,
  autoDeleteNotice: true,
  processingMode: 'offline',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: HistoryRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(0, 150)));
  } catch {
    // ignore storage quota errors
  }
}

export function appendHistoryRecord(record: HistoryRecord): HistoryRecord[] {
  const existing = loadHistory();
  const next = [record, ...existing].slice(0, 150);
  saveHistory(next);
  return next;
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
}

export function loadSavedInvoices(): InvoiceData[] {
  try {
    const raw = localStorage.getItem(INVOICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveInvoices(invoices: InvoiceData[]): void {
  try {
    localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices.slice(0, 50)));
  } catch {
    // ignore
  }
}

export function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return ['merge-pdf', 'compress-pdf', 'split-pdf', 'pdf-to-jpg', 'sign-pdf', 'edit-pdf'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return ['merge-pdf', 'compress-pdf', 'split-pdf', 'pdf-to-jpg', 'sign-pdf', 'edit-pdf'];
  }
}

export function saveFavorites(ids: string[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

export function getLocalStorageUsageBytes(): number {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('docubox_')) {
        total += (k.length + (localStorage.getItem(k)?.length || 0)) * 2;
      }
    }
  } catch {
    return 0;
  }
  return total;
}

export function exportAllDataJson(): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      settings: loadSettings(),
      history: loadHistory(),
      invoices: loadSavedInvoices(),
      favorites: loadFavorites(),
    },
    null,
    2
  );
}

export function importAllDataJson(raw: string): boolean {
  try {
    const parsed = JSON.parse(raw);
    if (parsed.settings) saveSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
    if (Array.isArray(parsed.history)) saveHistory(parsed.history);
    if (Array.isArray(parsed.invoices)) saveInvoices(parsed.invoices);
    if (Array.isArray(parsed.favorites)) saveFavorites(parsed.favorites);
    return true;
  } catch {
    return false;
  }
}
