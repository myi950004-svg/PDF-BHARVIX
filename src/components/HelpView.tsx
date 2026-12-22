import { TOOL_CATEGORIES, TOOLS_CATALOG } from '../data/toolsCatalog';

export function HelpView({ onSelectCategory }: { onSelectCategory: (id: typeof TOOL_CATEGORIES[number]['id']) => void }) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Help & Support</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Quick guide to DocuBox PDF modules, local privacy guarantees, and supported file formats.
        </p>
      </div>

      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-sm text-slate-600 dark:text-slate-400">
        <h2 className="font-semibold text-slate-900 dark:text-white">How local processing works</h2>
        <p>
          Every PDF merge, split, rotation, watermark, compression, redaction, signature, QR code, e-invoice XML, and image conversion runs directly inside your browser using modern Web APIs (<span className="font-mono text-xs">pdf-lib</span>, <span className="font-mono text-xs">pdf.js</span>, <span className="font-mono text-xs">JSZip</span>, <span className="font-mono text-xs">SheetJS</span>, <span className="font-mono text-xs">Mammoth</span>, and <span className="font-mono text-xs">WebCrypto AES-256-GCM</span>).
        </p>
        <p>
          Click <strong>Try sample PDF</strong> inside any PDF tool to test workflows immediately without uploading your own files.
        </p>
      </div>

      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">All 11 Tool Categories ({TOOLS_CATALOG.length} tools)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
          {TOOL_CATEGORIES.map((c) => {
            const count = TOOLS_CATALOG.filter((t) => t.category === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCategory(c.id)}
                className="text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-red-500/50 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white">{c.label}</span>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">{count}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{c.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-sm">
        <h2 className="font-semibold text-slate-900 dark:text-white">Frequently asked questions</h2>
        <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs text-slate-600 dark:text-slate-400">
          <div className="py-3">
            <p className="font-semibold text-slate-900 dark:text-white">Are my files uploaded to a server?</p>
            <p className="mt-1">No. All tools execute 100% locally in your browser memory. Only lightweight history metadata (filename, tool, size, timestamp) is optionally stored in localStorage.</p>
          </div>
          <div className="py-3">
            <p className="font-semibold text-slate-900 dark:text-white">How does Protect PDF / Unlock PDF encryption work?</p>
            <p className="mt-1">Protect PDF wraps documents inside a cryptographically strong AES-256-GCM encrypted <span className="font-mono">.dbxvault</span> container derived via 120,000 PBKDF2 SHA-256 rounds. Open it anytime in Unlock PDF with your password.</p>
          </div>
          <div className="py-3">
            <p className="font-semibold text-slate-900 dark:text-white">Which e-invoice standards are supported?</p>
            <p className="mt-1">You can generate, parse, preview, and structurally validate XRechnung (UBL 2.1), Peppol BIS Billing 3.0, and ZUGFeRD / Factur-X (CII) XML files.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
