import { useState } from 'react';
import { Download, Loader2, Copy, Check } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { createTextDocumentPdf, extractPdfTextByPage, generateSamplePdf, transformPdfVisual } from '../../utils/pdfEngine';
import { downloadBytes, downloadText, formatBytes, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function OptimizeColorTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [quality, setQuality] = useState(0.65);
  const [scale, setScale] = useState(1.25);
  const [brightness, setBrightness] = useState(1);
  const [contrast, setContrast] = useState(1);
  const [saturation, setSaturation] = useState(1);
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [lastPdf, setLastPdf] = useState<{ bytes: Uint8Array; name: string } | null>(null);
  const [savings, setSavings] = useState<{ before: number; after: number } | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isCompress = tool.id === 'compress-pdf';
  const isAdjust = tool.id === 'adjust-colors';
  const isOcr = tool.id === 'pdf-ocr';

  const loadSample = async () => {
    setFiles([await generateSamplePdf('Optimization Sample')]);
  };

  const handleRun = async () => {
    if (!files.length) return;
    setProcessing(true);
    setProgress(0);
    setError(null);
    setStatus(null);
    setSavings(null);
    setLastPdf(null);
    const file = files[0];
    const base = sanitizeBaseName(file.name);

    try {
      if (isOcr) {
        if (file.type === 'application/pdf') {
          const pages = await extractPdfTextByPage(file);
          const combined = pages.map((p) => `--- Page ${p.page} ---\n${p.text}`).join('\n\n');
          setOcrText(combined || 'No embedded text stream detected. Scanned image-only pages can be typed or pasted below to build a searchable PDF.');
          setStatus(`Extracted text from ${pages.length} page(s). Review below or export searchable PDF.`);
        } else {
          setOcrText(`Image loaded: ${file.name}\nPaste or transcribe text here to build a searchable PDF document.`);
          setStatus('Image ready. Enter or review text below to export a searchable PDF.');
        }
        setProgress(100);
      } else {
        const bytes = await transformPdfVisual(file, {
          scale,
          quality: isCompress ? quality : 0.85,
          grayscale: tool.id === 'pdf-grayscale',
          invert: tool.id === 'invert-colors',
          cmykSim: tool.id === 'pdf-to-cmyk',
          brightness: isAdjust ? brightness : 1,
          contrast: isAdjust ? contrast : 1,
          saturation: isAdjust ? saturation : 1,
          onProgress: setProgress,
        });
        const suffix = tool.id.replace('pdf-', '').replace('-pdf', '');
        const outName = `${base}_${suffix}.pdf`;
        setLastPdf({ bytes, name: outName });
        downloadBytes(bytes, outName);
        setSavings({ before: file.size, after: bytes.byteLength });
        setStatus(`Exported ${outName} (${formatBytes(bytes.byteLength)}).`);
        onRecord(file.name, outName, file.size, bytes.byteLength);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const exportOcrPdf = async () => {
    if (!ocrText.trim()) return;
    const base = files[0] ? sanitizeBaseName(files[0].name) : 'ocr_document';
    const bytes = await createTextDocumentPdf({
      title: `${base} (OCR Text)`,
      subtitle: 'Searchable text document exported locally',
      body: ocrText,
    });
    downloadBytes(bytes, `${base}_searchable.pdf`);
    onRecord(files[0]?.name || 'scan', `${base}_searchable.pdf`, files[0]?.size || 0, bytes.byteLength);
  };

  const diffPct = savings ? Math.round(((savings.before - savings.after) / Math.max(1, savings.before)) * 100) : 0;

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={isOcr ? '.pdf,image/*' : '.pdf'}
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setSavings(null);
          setLastPdf(null);
          setOcrText('');
        }}
        onLoadSample={loadSample}
        compact={files.length > 0}
      />

      {files.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          {isCompress && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Light (High Quality)', q: 0.85, s: 1.6 },
                  { label: 'Balanced', q: 0.65, s: 1.25 },
                  { label: 'Strong', q: 0.45, s: 1.0 },
                  { label: 'Extreme', q: 0.3, s: 0.85 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setQuality(preset.q);
                      setScale(preset.s);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                      quality === preset.q && scale === preset.s
                        ? 'bg-red-600 text-white border-red-600'
                        : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
                  Image compression quality: <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                  <input type="range" min={0.25} max={0.95} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-red-600" />
                </label>
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
                  Render resolution scale: <span className="font-mono tabular-nums">{Math.round(scale * 72)} DPI</span>
                  <input type="range" min={0.8} max={2.0} step={0.1} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-red-600" />
                </label>
              </div>
            </div>
          )}

          {isAdjust && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <label className="text-xs font-medium space-y-1.5">
                Brightness ({Math.round(brightness * 100)}%)
                <input type="range" min={0.5} max={1.5} step={0.05} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
              <label className="text-xs font-medium space-y-1.5">
                Contrast ({Math.round(contrast * 100)}%)
                <input type="range" min={0.5} max={1.6} step={0.05} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
              <label className="text-xs font-medium space-y-1.5">
                Saturation ({Math.round(saturation * 100)}%)
                <input type="range" min={0} max={2} step={0.1} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
            </div>
          )}

          {tool.id === 'pdf-grayscale' && <p className="text-sm text-slate-600 dark:text-slate-400">Converts every page cleanly into luminance-balanced grayscale (B&amp;W) for printing or reduced ink consumption.</p>}
          {tool.id === 'invert-colors' && <p className="text-sm text-slate-600 dark:text-slate-400">Inverts RGB values on every page to produce a dark background with light text for comfortable low-light reading.</p>}
          {tool.id === 'pdf-to-cmyk' && <p className="text-sm text-slate-600 dark:text-slate-400">Soft-clips saturated RGB highlights to match commercial CMYK print gamut density.</p>}
          {tool.id === 'rasterize-pdf' && <p className="text-sm text-slate-600 dark:text-slate-400">Renders all vector graphics, fonts, and layers into static high-DPI page images inside a clean PDF.</p>}
          {isOcr && <p className="text-sm text-slate-600 dark:text-slate-400">Extracts existing text streams locally from PDFs so you can inspect, edit, copy, or re-export a searchable PDF.</p>}

          {processing && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                <span>Processing pages locally…</span>
                <span>{progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-red-600 transition-all duration-150" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={handleRun}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isOcr ? 'Extract Text' : 'Process & Download PDF'}
            </button>
            {lastPdf && (
              <button
                type="button"
                onClick={() => downloadBytes(lastPdf.bytes, lastPdf.name)}
                className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Download again
              </button>
            )}
            {status && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</span>}
            {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
          </div>

          {savings && (
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 text-sm">
              <div>
                <p className="text-xs text-slate-500">Original</p>
                <p className="font-mono font-semibold tabular-nums">{formatBytes(savings.before)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Output</p>
                <p className="font-mono font-semibold tabular-nums">{formatBytes(savings.after)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Delta</p>
                <p className={`font-mono font-semibold tabular-nums ${diffPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}`}>
                  {diffPct >= 0 ? `-${diffPct}% smaller` : `+${Math.abs(diffPct)}% larger`}
                </p>
              </div>
            </div>
          )}

          {isOcr && ocrText && (
            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <textarea
                value={ocrText}
                onChange={(e) => setOcrText(e.target.value)}
                rows={10}
                className="w-full p-3 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(ocrText);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy text'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadText(ocrText, `${sanitizeBaseName(files[0]?.name || 'ocr')}.txt`)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700"
                >
                  Download .TXT
                </button>
                <button
                  type="button"
                  onClick={exportOcrPdf}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                >
                  Export Searchable PDF
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
