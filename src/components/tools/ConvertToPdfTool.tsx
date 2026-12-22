import { useState } from 'react';
import JSZip from 'jszip';
import { Download, Loader2 } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { anyFileToPdf } from '../../utils/converters';
import { downloadBlob, downloadBytes, formatBytes, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function ConvertToPdfTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter' | 'Legal' | 'A3'>('A4');
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<Array<{ name: string; method: string; size: number }>>([]);
  const [error, setError] = useState<string | null>(null);

  const handleConvert = async () => {
    if (!files.length) return;
    setProcessing(true);
    setError(null);
    setResults([]);
    const log: Array<{ name: string; method: string; size: number }> = [];

    try {
      if (files.length === 1) {
        const res = await anyFileToPdf(files[0], pageSize);
        const outName = `${sanitizeBaseName(files[0].name)}.pdf`;
        downloadBytes(res.bytes, outName);
        log.push({ name: outName, method: res.method, size: res.bytes.byteLength });
        onRecord(files[0].name, outName, files[0].size, res.bytes.byteLength);
      } else {
        const zip = new JSZip();
        let totalOut = 0;
        for (const f of files) {
          const res = await anyFileToPdf(f, pageSize);
          const outName = `${sanitizeBaseName(f.name)}.pdf`;
          zip.file(outName, res.bytes);
          totalOut += res.bytes.byteLength;
          log.push({ name: outName, method: res.method, size: res.bytes.byteLength });
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        const zipName = `converted_${files.length}_pdfs.zip`;
        downloadBlob(blob, zipName);
        onRecord(`${files.length} files`, zipName, files.reduce((s, f) => s + f.size, 0), totalOut);
      }
      setResults(log);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Conversion failed for this file type.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={tool.accept || '*/*'}
        multiple
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setResults([]);
        }}
        compact={files.length > 0}
        title={`Drop files for ${tool.name}`}
      />

      {files.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1 block max-w-xs">
            Output page size
            <select value={pageSize} onChange={(e) => setPageSize(e.target.value as typeof pageSize)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm block">
              <option value="A4">A4 (210 × 297 mm)</option>
              <option value="Letter">Letter (216 × 279 mm)</option>
              <option value="Legal">Legal (216 × 356 mm)</option>
              <option value="A3">A3 (297 × 420 mm)</option>
            </select>
          </label>

          <button
            type="button"
            disabled={processing}
            onClick={handleConvert}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Convert {files.length > 1 ? `${files.length} Files to PDF ZIP` : 'to PDF'}
          </button>

          {error && <p className="text-xs font-medium text-red-600">{error}</p>}

          {results.length > 0 && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800 pt-2">
              {results.map((r, i) => (
                <div key={i} className="py-2 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{r.name}</p>
                    <p className="text-slate-500">{r.method}</p>
                  </div>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">{formatBytes(r.size)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
