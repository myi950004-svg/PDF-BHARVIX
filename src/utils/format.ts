export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 100 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function sanitizeBaseName(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || 'document';
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime = 'application/pdf'): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  downloadBlob(new Blob([copy], { type: mime }), filename);
}

export function downloadText(content: string, filename: string, mime = 'text/plain;charset=utf-8'): void {
  downloadBlob(new Blob([content], { type: mime }), filename);
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}_${Date.now().toString(36)}`;
}

export function parsePageRanges(input: string, maxPages: number): number[] {
  const cleaned = input.trim();
  if (!cleaned) return Array.from({ length: maxPages }, (_, i) => i);
  const result = new Set<number>();
  for (const part of cleaned.split(',')) {
    const token = part.trim();
    if (!token) continue;
    if (token.includes('-')) {
      const [startStr, endStr] = token.split('-').map((s) => s.trim());
      const start = Math.max(1, parseInt(startStr, 10) || 1);
      const end = Math.min(maxPages, parseInt(endStr, 10) || maxPages);
      for (let p = Math.min(start, end); p <= Math.max(start, end); p++) {
        if (p >= 1 && p <= maxPages) result.add(p - 1);
      }
    } else {
      const p = parseInt(token, 10);
      if (p >= 1 && p <= maxPages) result.add(p - 1);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export function generateStrongPassword(options: {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
}): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const syms = '!@#$%^&*()-_=+[]{}:;,.?';

  let charset = '';
  const guaranteed: string[] = [];
  if (options.uppercase) {
    charset += upper;
    guaranteed.push(upper);
  }
  if (options.lowercase) {
    charset += lower;
    guaranteed.push(lower);
  }
  if (options.numbers) {
    charset += nums;
    guaranteed.push(nums);
  }
  if (options.symbols) {
    charset += syms;
    guaranteed.push(syms);
  }
  if (!charset) charset = lower + nums;

  const length = Math.max(6, Math.min(64, options.length));
  const randomBuf = new Uint32Array(length);
  crypto.getRandomValues(randomBuf);

  const chars: string[] = [];
  guaranteed.forEach((pool, idx) => {
    if (idx < length) {
      chars.push(pool[randomBuf[idx] % pool.length]);
    }
  });
  for (let i = chars.length; i < length; i++) {
    chars.push(charset[randomBuf[i] % charset.length]);
  }
  // Fisher-Yates shuffle with crypto random
  const shuffleBuf = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleBuf);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffleBuf[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function measurePasswordStrength(password: string): { score: number; label: string; colorClass: string } {
  let score = 0;
  if (password.length >= 8) score += 20;
  if (password.length >= 12) score += 20;
  if (password.length >= 16) score += 10;
  if (/[a-z]/.test(password)) score += 12;
  if (/[A-Z]/.test(password)) score += 13;
  if (/\d/.test(password)) score += 12;
  if (/[^a-zA-Z0-9]/.test(password)) score += 13;

  if (score < 40) return { score, label: 'Weak', colorClass: 'bg-red-600' };
  if (score < 70) return { score, label: 'Moderate', colorClass: 'bg-amber-500' };
  if (score < 90) return { score, label: 'Strong', colorClass: 'bg-emerald-600' };
  return { score: 100, label: 'Very strong', colorClass: 'bg-emerald-700' };
}

export function detectFileCategory(file: File): string {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf' || file.type === 'application/pdf') return 'PDF';
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'tif', 'tiff', 'heic'].includes(ext) || file.type.startsWith('image/')) return 'Image';
  if (['doc', 'docx', 'odt', 'rtf'].includes(ext)) return 'Word Document';
  if (['xls', 'xlsx', 'ods', 'csv'].includes(ext)) return 'Spreadsheet';
  if (['ppt', 'pptx', 'odp'].includes(ext)) return 'Presentation';
  if (['xml'].includes(ext)) return 'XML / E-Invoice';
  if (['txt', 'md', 'html', 'htm', 'eml', 'epub'].includes(ext)) return 'Text / Markup';
  return ext.toUpperCase() || 'File';
}

export const PAGE_SIZES_PT: Record<string, [number, number]> = {
  A4: [595.28, 841.89],
  A3: [841.89, 1190.55],
  A5: [419.53, 595.28],
  Letter: [612, 792],
  Legal: [612, 1008],
};

export function currencySymbol(currency: string): string {
  switch (currency) {
    case 'EUR': return '€';
    case 'USD': return '$';
    case 'INR': return '₹';
    case 'GBP': return '£';
    default: return currency + ' ';
  }
}

export function hexToRgbNorm(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.86, g: 0.15, b: 0.15 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}
