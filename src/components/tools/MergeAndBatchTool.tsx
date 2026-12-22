import { useState } from 'react';
import { ArrowUp, ArrowDown, Download, Loader2, Trash2 } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import {
  createBookletPdf,
  createNUpPdf,
  createPosterPdf,
  generateSamplePdf,
  mergePdfFiles,
  overlayPdf,
  transformPdfVisual,
} from '../../utils/pdfEngine';
import { imagesToPdf } from '../../utils/converters';
import { downloadBytes, formatBytes, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function MergeAndBatchTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [overlayFile, setOverlayFile] = useState<File[]>([]);
  const [overlayMode, setOverlayMode] = useState<'background' | 'foreground'>('background');
  const [overlayOpacity, setOverlayOpacity] = useState(0.9);
  const [nUpCount, setNUpCount] = useState<2 | 4 | 9 | 16>(4);
  const [nUpLandscape, setNUpLandscape] = useState(true);
  const [posterCols, setPosterCols] = useState(2);
  const [posterRows, setPosterRows] = useState(2);
  const [creatorProfile, setCreatorProfile] = useState<'merge' | 'merge-compress' | 'merge-grayscale'>('merge');
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isOverlay = tool.id === 'pdf-overlay';
  const isNUp = tool.id === 'pages-per-sheet';
  const isBooklet = tool.id === 'create-booklet';
  const isPoster = tool.id === 'print-poster';
  const isCreator = tool.id === 'desktop-creator';

  const move = (idx: number, dir: -1 | 1) => {
    setFiles((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const loadSample = async () => {
    if (tool.id === 'merge-pdf' || isCreator) {
      const s1 = await generateSamplePdf('Report Part A');
      const s2 = await generateSamplePdf('Report Part B');
      setFiles([s1, s2]);
    } else if (isOverlay) {
      const base = await generateSamplePdf('Document Body');
      const stamp = await generateSamplePdf('Letterhead Overlay');
      setFiles([base]);
      setOverlayFile([stamp]);
    } else {
      const s = await generateSamplePdf('Layout Preview Document');
      setFiles([s]);
    }
  };

  const handleRun = async () => {
    if (!files.length) return;
    setProcessing(true);
    setError(null);
    setStatus(null);
    const inputSize = files.reduce((s, f) => s + f.size, 0);
    const base = sanitizeBaseName(files[0].name);

    try {
      let bytes: Uint8Array;
      let outName = `${base}_merged.pdf`;

      if (isOverlay) {
        if (!overlayFile.length) {
          setError('Please select a second PDF file to use as the overlay or letterhead.');
          setProcessing(false);
          return;
        }
        bytes = await overlayPdf(files[0], overlayFile[0], overlayMode, overlayOpacity);
        outName = `${base}_overlay.pdf`;
      } else if (isNUp) {
        bytes = await createNUpPdf(files[0], nUpCount, nUpLandscape);
        outName = `${base}_${nUpCount}up.pdf`;
      } else if (isBooklet) {
        bytes = await createBookletPdf(files[0]);
        outName = `${base}_booklet.pdf`;
      } else if (isPoster) {
        bytes = await createPosterPdf(files[0], posterCols, posterRows);
        outName = `${base}_poster_${posterCols}x${posterRows}.pdf`;
      } else if (isCreator) {
        // Normalize images to PDFs first, then merge
        const normalized: File[] = [];
        for (const f of files) {
          if (f.type.startsWith('image/')) {
            const imgPdf = await imagesToPdf([f], { pageSize: 'A4', orientation: 'auto', marginPt: 20 });
            const copy = new Uint8Array(imgPdf.byteLength);
            copy.set(imgPdf);
            normalized.push(new File([copy], `${sanitizeBaseName(f.name)}.pdf`, { type: 'application/pdf' }));
          } else {
            normalized.push(f);
          }
        }
        bytes = await mergePdfFiles(normalized);
        if (creatorProfile !== 'merge') {
          const copy = new Uint8Array(bytes.byteLength);
          copy.set(bytes);
          bytes = await transformPdfVisual(new File([copy], 'combined.pdf', { type: 'application/pdf' }), {
            scale: 1.25,
            quality: 0.65,
            grayscale: creatorProfile === 'merge-grayscale',
          });
        }
        outName = `creator_batch_${creatorProfile}.pdf`;
      } else {
        bytes = await mergePdfFiles(files);
        outName = files.length > 1 ? `merged_${files.length}_pdfs.pdf` : `${base}_copy.pdf`;
      }

      downloadBytes(bytes, outName);
      setStatus(`Done! Downloaded ${outName} (${formatBytes(bytes.byteLength)}).`);
      onRecord(files.map((f) => f.name).join(', '), outName, inputSize, bytes.byteLength);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept={isCreator ? '.pdf,image/*' : '.pdf'}
        multiple={tool.id === 'merge-pdf' || isCreator}
        files={files}
        onFilesChange={setFiles}
        onLoadSample={loadSample}
        sampleLabel={isOverlay ? 'Try sample pair' : tool.id === 'merge-pdf' || isCreator ? 'Load 2 sample PDFs' : 'Try sample PDF'}
        compact={files.length > 0}
        title={isOverlay ? 'Step 1: Drop base PDF document' : isCreator ? 'Drop PDFs or images into batch queue' : 'Drop PDF files here'}
      />

      {isOverlay && (
        <div className="space-y-3">
          <FileDropzone
            accept=".pdf"
            multiple={false}
            files={overlayFile}
            onFilesChange={setOverlayFile}
            compact
            title="Step 2: Drop overlay / letterhead PDF"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
              Layer placement
              <select
                value={overlayMode}
                onChange={(e) => setOverlayMode(e.target.value as 'background' | 'foreground')}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="background">Behind base pages (Letterhead / Background)</option>
                <option value="foreground">On top of base pages (Stamp / Watermark)</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
              Overlay opacity ({Math.round(overlayOpacity * 100)}%)
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={overlayOpacity}
                onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                className="w-full accent-red-600"
              />
            </label>
          </div>
        </div>
      )}

      {files.length > 1 && (tool.id === 'merge-pdf' || isCreator) && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">
            Queue order ({files.length} files · {formatBytes(files.reduce((s, f) => s + f.size, 0))})
          </div>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {files.map((f, i) => (
              <div key={`${f.name}_${i}`} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-slate-400 w-5">{i + 1}.</span>
                  <span className="truncate font-medium text-slate-900 dark:text-white">{f.name}</span>
                  <span className="text-xs text-slate-400 tabular-nums shrink-0">{formatBytes(f.size)}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === files.length - 1} className="p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" aria-label="Remove" onClick={() => setFiles(files.filter((_, idx) => idx !== i))} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isCreator && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5 block">
            Output format profile
            <select
              value={creatorProfile}
              onChange={(e) => setCreatorProfile(e.target.value as typeof creatorProfile)}
              className="w-full sm:w-80 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm block"
            >
              <option value="merge">Standard PDF (High fidelity merge)</option>
              <option value="merge-compress">Compact Web PDF (Merge + Compress)</option>
              <option value="merge-grayscale">Print B&W PDF (Merge + Grayscale)</option>
            </select>
          </label>
        </div>
      )}

      {isNUp && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Pages per sheet</span>
            <div className="flex gap-2">
              {([2, 4, 9, 16] as const).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNUpCount(n)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                    nUpCount === n
                      ? 'bg-red-600 text-white border-red-600'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {n} up
                </button>
              ))}
            </div>
          </div>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Sheet orientation
            <select
              value={nUpLandscape ? 'landscape' : 'portrait'}
              onChange={(e) => setNUpLandscape(e.target.value === 'landscape')}
              className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              <option value="landscape">Landscape (A4 wide)</option>
              <option value="portrait">Portrait (A4 tall)</option>
            </select>
          </label>
        </div>
      )}

      {isPoster && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Horizontal sheets (columns): {posterCols}
            <input type="range" min={1} max={5} value={posterCols} onChange={(e) => setPosterCols(Number(e.target.value))} className="w-full accent-red-600" />
          </label>
          <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1.5">
            Vertical sheets (rows): {posterRows}
            <input type="range" min={1} max={5} value={posterRows} onChange={(e) => setPosterRows(Number(e.target.value))} className="w-full accent-red-600" />
          </label>
        </div>
      )}

      {isBooklet && files.length > 0 && (
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-400">
          Pages are automatically padded to a multiple of 4 and imposed in saddle-stitch order with a center fold guide on A4 landscape sheets. Print double-sided (flip on short edge), fold in half, and staple.
        </div>
      )}

      {files.length > 0 && (
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={processing}
            onClick={handleRun}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
          >
            {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {isOverlay ? 'Apply Overlay & Download' : isNUp ? 'Generate N-up PDF' : isBooklet ? 'Create Booklet PDF' : isPoster ? `Generate ${posterCols}×${posterRows} Poster PDF` : isCreator ? 'Run Batch & Download PDF' : 'Merge & Download PDF'}
          </button>
          {status && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</span>}
          {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
        </div>
      )}
    </div>
  );
}
