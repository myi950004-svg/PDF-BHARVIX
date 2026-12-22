import { useState } from 'react';
import { Lock, Unlock, RefreshCw, Copy, Check, Loader2 } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { decryptVaultBytes, encryptBytesWithPassword } from '../../utils/cryptoVault';
import { fileToBytes, generateSamplePdf } from '../../utils/pdfEngine';
import {
  downloadBytes,
  formatBytes,
  generateStrongPassword,
  measurePasswordStrength,
  sanitizeBaseName,
} from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function SecurityTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [password, setPassword] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowEdit, setAllowEdit] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Generator state
  const [genLength, setGenLength] = useState(18);
  const [useUpper, setUseUpper] = useState(true);
  const [useLower, setUseLower] = useState(true);
  const [useNum, setUseNum] = useState(true);
  const [useSym, setUseSym] = useState(true);
  const [generated, setGenerated] = useState(() =>
    generateStrongPassword({ length: 18, uppercase: true, lowercase: true, numbers: true, symbols: true })
  );
  const [copied, setCopied] = useState(false);

  const isGen = tool.id === 'generate-password';
  const isUnlock = tool.id === 'unlock-pdf';

  const regen = () => {
    setGenerated(
      generateStrongPassword({
        length: genLength,
        uppercase: useUpper,
        lowercase: useLower,
        numbers: useNum,
        symbols: useSym,
      })
    );
    setCopied(false);
  };

  const strength = measurePasswordStrength(isGen ? generated : password);

  const handleProtectOrUnlock = async () => {
    if (!files.length) return;
    if (!password) {
      setError('Please enter a password.');
      return;
    }
    setProcessing(true);
    setError(null);
    setStatus(null);

    try {
      const bytes = await fileToBytes(files[0]);
      if (isUnlock) {
        const res = await decryptVaultBytes(bytes, password);
        downloadBytes(res.bytes, res.name);
        setStatus(`Unlocked and downloaded ${res.name} (${formatBytes(res.bytes.byteLength)}).`);
        onRecord(files[0].name, res.name, files[0].size, res.bytes.byteLength);
      } else {
        const encrypted = await encryptBytesWithPassword(bytes, password, files[0].name, {
          allowPrint,
          allowCopy,
          allowEdit,
        });
        const outName = `${sanitizeBaseName(files[0].name)}.dbxvault`;
        downloadBytes(encrypted, outName, 'application/octet-stream');
        setStatus(`Encrypted with AES-256-GCM into ${outName} (${formatBytes(encrypted.byteLength)}). Use Unlock PDF with the same password to restore.`);
        onRecord(files[0].name, outName, files[0].size, encrypted.byteLength);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Incorrect password or invalid encrypted file.');
    } finally {
      setProcessing(false);
    }
  };

  if (isGen) {
    return (
      <div className="max-w-2xl p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={generated}
              className="flex-1 h-12 px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-base tracking-wide text-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(generated);
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }}
              className="h-12 px-4 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={regen}
              aria-label="Generate new password"
              className="h-12 px-3 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div className={`h-full ${strength.colorClass} transition-all`} style={{ width: `${strength.score}%` }} />
            </div>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">{strength.label}</span>
          </div>
        </div>

        <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
          Password length: <span className="font-mono tabular-nums">{genLength}</span> characters
          <input type="range" min={8} max={48} value={genLength} onChange={(e) => setGenLength(Number(e.target.value))} className="w-full accent-red-600" />
        </label>

        <div className="grid grid-cols-2 gap-3 text-sm">
          {[
            { label: 'Uppercase (A–Z)', val: useUpper, set: setUseUpper },
            { label: 'Lowercase (a–z)', val: useLower, set: setUseLower },
            { label: 'Numbers (0–9)', val: useNum, set: setUseNum },
            { label: 'Special symbols (!@#$)', val: useSym, set: setUseSym },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={opt.val} onChange={(e) => opt.set(e.target.checked)} className="accent-red-600" />
              {opt.label}
            </label>
          ))}
        </div>

        <button type="button" onClick={regen} className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700">
          Generate Password
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={isUnlock ? '.dbxvault,.pdf' : '.pdf'}
        files={files}
        onFilesChange={setFiles}
        onLoadSample={!isUnlock ? async () => setFiles([await generateSamplePdf('Confidential Agreement')]) : undefined}
        compact={files.length > 0}
        title={isUnlock ? 'Drop an encrypted .dbxvault file' : 'Drop a PDF to encrypt with AES-256-GCM'}
      />

      {files.length > 0 && (
        <div className="max-w-xl p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            {isUnlock ? 'Enter decryption password' : 'Set encryption password'}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter strong password"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </label>

          {!isUnlock && password && (
            <div className="flex items-center gap-3">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className={`h-full ${strength.colorClass}`} style={{ width: `${strength.score}%` }} />
              </div>
              <span className="text-xs text-slate-500">{strength.label}</span>
            </div>
          )}

          {!isUnlock && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800 text-sm">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Embedded permission policy</p>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={allowPrint} onChange={(e) => setAllowPrint(e.target.checked)} className="accent-red-600" /> Allow printing</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={allowCopy} onChange={(e) => setAllowCopy(e.target.checked)} className="accent-red-600" /> Allow copying text</label>
              <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={allowEdit} onChange={(e) => setAllowEdit(e.target.checked)} className="accent-red-600" /> Allow editing</label>
              <p className="text-xs text-slate-500 pt-1">
                Uses WebCrypto PBKDF2 (120,000 SHA-256 rounds) + AES-256-GCM directly in your browser. Zero plaintext leaves your device.
              </p>
            </div>
          )}

          <button
            type="button"
            disabled={processing}
            onClick={handleProtectOrUnlock}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : isUnlock ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {isUnlock ? 'Decrypt & Restore PDF' : 'Encrypt & Download Vault'}
          </button>

          {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
          {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}
