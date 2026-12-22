import { useEffect, useState } from 'react';
import { RotateCw, RotateCcw, Trash2, ArrowLeft, ArrowRight, Download, Loader2, CheckSquare, Square, Scissors, GripVertical } from 'lucide-react';
import { PageThumbnailItem, ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import {
  assembleFromThumbnails,
  generateSamplePdf,
  halvePdfPages,
  renderPdfThumbnails,
  splitPdfToZip,
} from '../../utils/pdfEngine';
import { downloadBlob, downloadBytes, formatBytes, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number, pageCount?: number) => void;
}

export function PageOrganizerTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [pages, setPages] = useState<PageThumbnailItem[]>([]);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Split options
  const [splitMode, setSplitMode] = useState<'each' | 'every-n' | 'ranges' | 'even-odd'>('each');
  const [everyN, setEveryN] = useState(2);
  const [rangesText, setRangesText] = useState('1-2; 3');

  // Halve options
  const [halveDir, setHalveDir] = useState<'vertical' | 'horizontal'>('vertical');

  const isSplit = tool.id === 'split-pdf';
  const isHalve = tool.id === 'halve-pages';
  const isExtract = tool.id === 'extract-pages';
  const isRemove = tool.id === 'remove-pages';

  useEffect(() => {
    let active = true;
    if (!files.length) {
      setPages([]);
      return;
    }
    setLoading(true);
    setError(null);
    setStatus(null);
    renderPdfThumbnails(files, 0.36)
      .then((res) => {
        if (!active) return;
        setPages(
          res.map((p) => ({
            ...p,
            selected: isRemove ? false : true,
          }))
        );
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Could not read PDF pages.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [files, isRemove]);

  const loadSample = async () => {
    const sample = await generateSamplePdf('Sample Multi-Page Document');
    setFiles([sample]);
  };

  const rotatePage = (id: string, delta: number) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + delta + 360) % 360 } : p)));
  };

  const rotateAll = (delta: number) => {
    setPages((prev) => prev.map((p) => ({ ...p, rotation: (p.rotation + delta + 360) % 360 })));
  };

  const removePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    setPages((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleDropReorder = (from: number, to: number) => {
    if (from === to) return;
    setPages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p)));
  };

  const selectAll = (val: boolean) => {
    setPages((prev) => prev.map((p) => ({ ...p, selected: val })));
  };

  const handleExport = async () => {
    if (!files.length) return;
    setProcessing(true);
    setError(null);
    setStatus(null);
    const totalIn = files.reduce((s, f) => s + f.size, 0);
    const base = sanitizeBaseName(files[0].name);

    try {
      if (isSplit) {
        const { blob, count } = await splitPdfToZip(files[0], splitMode, { everyN, rangesText });
        const outName = `${base}_split_${count}_files.zip`;
        downloadBlob(blob, outName);
        setStatus(`Exported ${count} PDF files inside ${outName} (${formatBytes(blob.size)}).`);
        onRecord(files[0].name, outName, totalIn, blob.size, count);
      } else if (isHalve) {
        const bytes = await halvePdfPages(files[0], halveDir);
        const outName = `${base}_halved.pdf`;
        downloadBytes(bytes, outName);
        setStatus(`Halved ${pages.length} page(s) into ${pages.length * 2} pages (${formatBytes(bytes.byteLength)}).`);
        onRecord(files[0].name, outName, totalIn, bytes.byteLength, pages.length * 2);
      } else {
        const target = isExtract
          ? pages.filter((p) => p.selected)
          : isRemove
            ? pages.filter((p) => !p.selected)
            : pages;
        if (!target.length) {
          setError('No pages remaining to export. Adjust your selection.');
          setProcessing(false);
          return;
        }
        const bytes = await assembleFromThumbnails(files, target);
        const suffix = isExtract ? 'extracted' : isRemove ? 'cleaned' : tool.id.replace('-pages', '').replace('-pdf', '');
        const outName = `${base}_${suffix}.pdf`;
        downloadBytes(bytes, outName);
        setStatus(`Saved ${outName} with ${target.length} page(s) (${formatBytes(bytes.byteLength)}).`);
        onRecord(files[0].name, outName, totalIn, bytes.byteLength, target.length);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf"
        multiple={tool.id === 'assemble-pdf'}
        files={files}
        onFilesChange={setFiles}
        onLoadSample={loadSample}
        compact={files.length > 0}
        title={files.length ? 'Add or replace PDF files' : 'Drop a PDF to organize its pages'}
      />

      {loading && (
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Rendering page thumbnails locally…
        </div>
      )}

      {pages.length > 0 && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex flex-wrap items-center gap-2">
              {!isSplit && !isHalve && (
                <>
                  <button type="button" onClick={() => selectAll(true)} className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5" /> Select all
                  </button>
                  <button type="button" onClick={() => selectAll(false)} className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5">
                    <Square className="w-3.5 h-3.5" /> Clear
                  </button>
                  <button type="button" onClick={() => rotateAll(-90)} className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" /> Rotate all -90°
                  </button>
                  <button type="button" onClick={() => rotateAll(90)} className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5">
                    <RotateCw className="w-3.5 h-3.5" /> Rotate all +90°
                  </button>
                  <span className="text-[11px] text-slate-400 pl-1">Drag cards to reorder</span>
                </>
              )}

              {isSplit && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={splitMode}
                    onChange={(e) => setSplitMode(e.target.value as typeof splitMode)}
                    className="h-8 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                  >
                    <option value="each">Every single page</option>
                    <option value="every-n">Every N pages</option>
                    <option value="even-odd">Even & odd PDFs</option>
                    <option value="ranges">Custom ranges (semicolon separated)</option>
                  </select>
                  {splitMode === 'every-n' && (
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={everyN}
                      onChange={(e) => setEveryN(Number(e.target.value) || 1)}
                      className="h-8 w-20 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
                    />
                  )}
                  {splitMode === 'ranges' && (
                    <input
                      type="text"
                      value={rangesText}
                      onChange={(e) => setRangesText(e.target.value)}
                      placeholder="e.g. 1-2; 3"
                      className="h-8 w-44 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
                    />
                  )}
                </div>
              )}

              {isHalve && (
                <select
                  value={halveDir}
                  onChange={(e) => setHalveDir(e.target.value as typeof halveDir)}
                  className="h-8 px-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  <option value="vertical">Vertical split (Left / Right — A3 to A4)</option>
                  <option value="horizontal">Horizontal split (Top / Bottom)</option>
                </select>
              )}
            </div>

            <button
              type="button"
              disabled={processing}
              onClick={handleExport}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap"
            >
              {processing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isSplit ? <Scissors className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              {isSplit ? 'Split & Download ZIP' : isExtract ? `Extract Selected (${pages.filter((p) => p.selected).length})` : isRemove ? `Remove Selected (${pages.filter((p) => p.selected).length})` : isHalve ? 'Halve & Download PDF' : 'Save PDF'}
            </button>
          </div>

          {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
          {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}

          {/* Draggable Thumbnail Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {pages.map((p, idx) => (
              <div
                key={p.id}
                draggable={!isSplit && !isHalve}
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverIdx(idx);
                }}
                onDragLeave={() => setDragOverIdx(null)}
                onDrop={() => {
                  if (dragIdx !== null) handleDropReorder(dragIdx, idx);
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setDragOverIdx(null);
                }}
                className={`rounded-xl border p-2.5 bg-white dark:bg-slate-900 transition-all cursor-grab active:cursor-grabbing ${
                  dragOverIdx === idx && dragIdx !== idx
                    ? 'border-red-600 ring-2 ring-red-500/30 scale-[1.02]'
                    : p.selected && (isRemove || isExtract)
                      ? 'border-red-500 ring-1 ring-red-500/40'
                      : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleSelect(p.id)}
                  className="w-full aspect-[3/4] bg-slate-100 dark:bg-slate-800 rounded-lg overflow-hidden flex items-center justify-center relative"
                >
                  <img
                    src={p.thumbnailUrl}
                    alt={`Page ${p.pageIndex + 1}`}
                    style={{ transform: `rotate(${p.rotation}deg)` }}
                    className="max-w-full max-h-full object-contain transition-transform duration-200 pointer-events-none"
                  />
                  {isRemove && p.selected && (
                    <span className="absolute inset-0 bg-red-600/20 flex items-center justify-center text-xs font-bold text-red-700 dark:text-red-200">
                      Will remove
                    </span>
                  )}
                </button>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                    {!isSplit && !isHalve && <GripVertical className="w-3 h-3 text-slate-400" />}
                    Page {idx + 1}
                  </span>
                  <span>{p.rotation}°</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-1">
                  <button type="button" aria-label="Move left" onClick={() => movePage(idx, -1)} disabled={idx === 0} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" aria-label="Move right" onClick={() => movePage(idx, 1)} disabled={idx === pages.length - 1} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" aria-label="Rotate 90 degrees" onClick={() => rotatePage(p.id, 90)} className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                    <RotateCw className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" aria-label="Delete page" onClick={() => removePage(p.id)} className="p-1 rounded hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-500 hover:text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
