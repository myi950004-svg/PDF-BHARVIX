import { useState } from 'react';
import JSZip from 'jszip';
import { Download, Loader2 } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { convertImageFile } from '../../utils/converters';
import { downloadBlob, formatBytes, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function ImageToolsTool({ tool, initialFiles, onRecord }: Props) {
  const defaultMime = tool.id.endsWith('-to-png') ? 'image/png' : 'image/jpeg';
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [targetMime, setTargetMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>(defaultMime);
  const [quality, setQuality] = useState(tool.id === 'compress-images' ? 0.7 : 0.88);
  const [maxWidth, setMaxWidth] = useState(1920);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<Array<{ name: string; before: number; after: number }>>([]);
  const [error, setError] = useState<string | null>(null);

  const handleRun = async () => {
    if (!files.length) return;
    setProcessing(true);
    setError(null);
    setResults([]);
    const ext = targetMime === 'image/png' ? 'png' : targetMime === 'image/webp' ? 'webp' : 'jpg';
    const summary: Array<{ name: string; before: number; after: number }> = [];

    try {
      if (files.length === 1) {
        const res = await convertImageFile(files[0], targetMime, { quality, maxWidth, bgColor });
        const outName = `${sanitizeBaseName(files[0].name)}.${ext}`;
        downloadBlob(res.blob, outName);
        summary.push({ name: outName, before: files[0].size, after: res.blob.size });
        onRecord(files[0].name, outName, files[0].size, res.blob.size);
      } else {
        const zip = new JSZip();
        let totalOut = 0;
        for (const f of files) {
          const res = await convertImageFile(f, targetMime, { quality, maxWidth, bgColor });
          const outName = `${sanitizeBaseName(f.name)}.${ext}`;
          zip.file(outName, res.blob);
          totalOut += res.blob.size;
          summary.push({ name: outName, before: f.size, after: res.blob.size });
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, `images_${ext}.zip`);
        onRecord(`${files.length} images`, `images_${ext}.zip`, files.reduce((s, f) => s + f.size, 0), totalOut);
      }
      setResults(summary);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not convert this image format in your browser.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={tool.accept || 'image/*'}
        multiple
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setResults([]);
        }}
        compact={files.length > 0}
        title={`Drop images for ${tool.name}`}
      />

      {files.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <label className="text-xs font-medium space-y-1">
              Target format
              <select value={targetMime} onChange={(e) => setTargetMime(e.target.value as typeof targetMime)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                <option value="image/jpeg">JPG</option>
                <option value="image/png">PNG</option>
                <option value="image/webp">WEBP</option>
              </select>
            </label>
            <label className="text-xs font-medium space-y-1">
              Quality ({Math.round(quality * 100)}%)
              <input type="range" min={0.2} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-red-600" />
            </label>
            <label className="text-xs font-medium space-y-1">
              Max width (px)
              <input type="number" min={200} max={6000} value={maxWidth} onChange={(e) => setMaxWidth(Number(e.target.value) || 1920)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums" />
            </label>
            {targetMime === 'image/jpeg' && (
              <label className="text-xs font-medium space-y-1">
                Alpha fill color
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} className="block w-12 h-9 rounded border border-slate-300 cursor-pointer" />
              </label>
            )}
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={handleRun}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {files.length > 1 ? `Process & Download ZIP (${files.length})` : 'Process & Download Image'}
          </button>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          {results.length > 0 && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 pt-2">
              {results.map((r, i) => {
                const pct = Math.round(((r.before - r.after) / Math.max(1, r.before)) * 100);
                return (
                  <div key={i} className="py-2 flex items-center justify-between text-xs tabular-nums">
                    <span className="font-medium text-slate-900 dark:text-white truncate">{r.name}</span>
                    <span className="text-slate-500">
                      {formatBytes(r.before)} → <strong className="text-emerald-700 dark:text-emerald-400">{formatBytes(r.after)}</strong> ({pct >= 0 ? `-${pct}%` : `+${Math.abs(pct)}%`})
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
