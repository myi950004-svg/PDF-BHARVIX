import { useEffect, useState } from 'react';
import { Download, Loader2, Plus, Trash2, Printer } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import {
  addBookmarkTocPage,
  addHeaderFooterToPdf,
  addPageNumbersToPdf,
  addWatermarkToPdf,
  flattenPdfFile,
  generateSamplePdf,
  inspectPdfInfo,
  removePdfMetadata,
  repairAndOptimizePdf,
  resizePdfPages,
  setPdfViewerPreferences,
  updatePdfMetadata,
} from '../../utils/pdfEngine';
import { downloadBytes, formatBytes, sanitizeBaseName } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function PdfPropertiesTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Watermark
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmOpacity, setWmOpacity] = useState(0.25);
  const [wmSize, setWmSize] = useState(44);
  const [wmRot, setWmRot] = useState(38);
  const [wmColor, setWmColor] = useState('#DC2626');
  const [wmPos, setWmPos] = useState<'diagonal' | 'center' | 'top' | 'bottom' | 'tile'>('diagonal');
  const [wmImage, setWmImage] = useState<File[]>([]);

  // Page numbers
  const [pnFormat, setPnFormat] = useState<'number' | 'page-of' | 'slash'>('page-of');
  const [pnPos, setPnPos] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right'>('bottom-center');
  const [pnSize, setPnSize] = useState(10);
  const [pnStart, setPnStart] = useState(1);
  const [pnColor, setPnColor] = useState('#334155');

  // Header / Footer
  const [hLeft, setHLeft] = useState('{file}');
  const [hRight, setHRight] = useState('{date}');
  const [fLeft, setFLeft] = useState('DocuBox PDF');
  const [fRight, setFRight] = useState('Page {page} of {pages}');

  // Resize
  const [targetSize, setTargetSize] = useState('A4');
  const [customW, setCustomW] = useState(210);
  const [customH, setCustomH] = useState(297);

  // Metadata
  const [meta, setMeta] = useState({ title: '', author: '', subject: '', keywords: '', creator: '' });

  // Bookmarks
  const [bookmarks, setBookmarks] = useState<Array<{ title: string; page: number }>>([
    { title: '1. Executive Summary', page: 1 },
    { title: '2. Invoice & Compliance', page: 2 },
    { title: '3. Appendix', page: 3 },
  ]);

  // Viewer Prefs
  const [pageLayout, setPageLayout] = useState<'SinglePage' | 'OneColumn' | 'TwoColumnLeft' | 'TwoPageLeft'>('OneColumn');
  const [hideToolbar, setHideToolbar] = useState(false);
  const [hideMenubar, setHideMenubar] = useState(false);
  const [fitWindow, setFitWindow] = useState(true);
  const [centerWindow, setCenterWindow] = useState(true);
  const [displayDocTitle, setDisplayDocTitle] = useState(true);

  useEffect(() => {
    if (tool.id === 'edit-metadata' && files.length) {
      inspectPdfInfo(files[0])
        .then((info) => {
          setMeta({
            title: info.title,
            author: info.author,
            subject: info.subject,
            keywords: info.keywords,
            creator: info.creator,
          });
        })
        .catch(() => undefined);
    }
  }, [tool.id, files]);

  const loadSample = async () => {
    setFiles([await generateSamplePdf('Document Properties Sample')]);
  };

  const handleRun = async () => {
    if (!files.length) return;
    setProcessing(true);
    setError(null);
    setStatus(null);
    const file = files[0];
    const base = sanitizeBaseName(file.name);

    try {
      let bytes: Uint8Array;
      let outName = `${base}_updated.pdf`;

      switch (tool.id) {
        case 'add-watermark':
          bytes = await addWatermarkToPdf(file, {
            text: wmText,
            opacity: wmOpacity,
            fontSize: wmSize,
            rotation: wmRot,
            colorHex: wmColor,
            position: wmPos,
            imageFile: wmImage[0] || null,
          });
          outName = `${base}_watermarked.pdf`;
          break;
        case 'add-page-numbers':
          bytes = await addPageNumbersToPdf(file, {
            format: pnFormat,
            position: pnPos,
            fontSize: pnSize,
            colorHex: pnColor,
            startNumber: pnStart,
          });
          outName = `${base}_numbered.pdf`;
          break;
        case 'add-header-footer':
          bytes = await addHeaderFooterToPdf(file, {
            headerLeft: hLeft,
            headerRight: hRight,
            footerLeft: fLeft,
            footerRight: fRight,
            fontSize: 9.5,
            colorHex: '#475569',
          });
          outName = `${base}_header_footer.pdf`;
          break;
        case 'resize-pdf':
          bytes = await resizePdfPages(file, targetSize, customW, customH);
          outName = `${base}_${targetSize.toLowerCase()}.pdf`;
          break;
        case 'edit-metadata':
          bytes = await updatePdfMetadata(file, meta);
          outName = `${base}_metadata.pdf`;
          break;
        case 'remove-metadata':
          bytes = await removePdfMetadata(file);
          outName = `${base}_clean_meta.pdf`;
          break;
        case 'bookmark-pdf':
          bytes = await addBookmarkTocPage(file, bookmarks);
          outName = `${base}_with_toc.pdf`;
          break;
        case 'flatten-pdf':
          bytes = await flattenPdfFile(file);
          outName = `${base}_flattened.pdf`;
          break;
        case 'viewer-preferences':
          bytes = await setPdfViewerPreferences(file, {
            pageLayout,
            hideToolbar,
            hideMenubar,
            fitWindow,
            centerWindow,
            displayDocTitle,
          });
          outName = `${base}_prefs.pdf`;
          break;
        case 'pdf-to-pdfa':
        case 'convert-pdf-pdfa':
          bytes = await repairAndOptimizePdf(file, true);
          outName = `${base}_pdfa.pdf`;
          break;
        case 'web-optimize':
        case 'repair-pdf':
        case 'print-pdf':
        case 'desktop-printer':
        default:
          bytes = await repairAndOptimizePdf(file, false);
          outName = `${base}_${tool.id === 'repair-pdf' ? 'repaired' : 'optimized'}.pdf`;
          break;
      }

      downloadBytes(bytes, outName);
      setStatus(`Saved ${outName} (${formatBytes(bytes.byteLength)}).`);
      onRecord(file.name, outName, file.size, bytes.byteLength);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf"
        files={files}
        onFilesChange={setFiles}
        onLoadSample={loadSample}
        compact={files.length > 0}
      />

      {files.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          {tool.id === 'add-watermark' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Watermark text
                <input value={wmText} onChange={(e) => setWmText(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Position
                <select value={wmPos} onChange={(e) => setWmPos(e.target.value as typeof wmPos)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                  <option value="diagonal">Diagonal center</option>
                  <option value="center">Horizontal center</option>
                  <option value="top">Top</option>
                  <option value="bottom">Bottom</option>
                  <option value="tile">Repeated tile grid</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Opacity ({Math.round(wmOpacity * 100)}%)
                <input type="range" min={0.05} max={1} step={0.05} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Font size ({wmSize}pt)
                <input type="range" min={14} max={96} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Rotation ({wmRot}°)
                <input type="range" min={-90} max={90} value={wmRot} onChange={(e) => setWmRot(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
              <div className="flex items-end gap-3">
                <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                  Color
                  <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} className="block w-12 h-9 rounded cursor-pointer border border-slate-300" />
                </label>
                <div className="flex-1 text-xs text-slate-500">
                  Optional image stamp (PNG/JPG):
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => setWmImage(e.target.files ? Array.from(e.target.files) : [])}
                    className="block mt-1 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {tool.id === 'add-page-numbers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Number format
                <select value={pnFormat} onChange={(e) => setPnFormat(e.target.value as typeof pnFormat)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                  <option value="page-of">Page 1 of N</option>
                  <option value="slash">1 / N</option>
                  <option value="number">1, 2, 3…</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Position
                <select value={pnPos} onChange={(e) => setPnPos(e.target.value as typeof pnPos)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                  <option value="bottom-center">Bottom center</option>
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="top-center">Top center</option>
                  <option value="top-right">Top right</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Start number
                <input type="number" min={1} value={pnStart} onChange={(e) => setPnStart(Number(e.target.value) || 1)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums" />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Font size ({pnSize}pt)
                <input type="range" min={8} max={24} value={pnSize} onChange={(e) => setPnSize(Number(e.target.value))} className="w-full accent-red-600" />
              </label>
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Text color
                <input type="color" value={pnColor} onChange={(e) => setPnColor(e.target.value)} className="block w-12 h-9 rounded border border-slate-300 cursor-pointer" />
              </label>
            </div>
          )}

          {tool.id === 'add-header-footer' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Tokens supported: <code className="font-mono">{'{page}'}</code>, <code className="font-mono">{'{pages}'}</code>, <code className="font-mono">{'{date}'}</code>, <code className="font-mono">{'{file}'}</code></p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-xs font-medium space-y-1">Header left<input value={hLeft} onChange={(e) => setHLeft(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
                <label className="text-xs font-medium space-y-1">Header right<input value={hRight} onChange={(e) => setHRight(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
                <label className="text-xs font-medium space-y-1">Footer left<input value={fLeft} onChange={(e) => setFLeft(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
                <label className="text-xs font-medium space-y-1">Footer right<input value={fRight} onChange={(e) => setFRight(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" /></label>
              </div>
            </div>
          )}

          {tool.id === 'resize-pdf' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="text-xs font-medium space-y-1">
                Target page size
                <select value={targetSize} onChange={(e) => setTargetSize(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm">
                  <option value="A4">A4 (210 × 297 mm)</option>
                  <option value="A3">A3 (297 × 420 mm)</option>
                  <option value="A5">A5 (148 × 210 mm)</option>
                  <option value="Letter">Letter (216 × 279 mm)</option>
                  <option value="Legal">Legal (216 × 356 mm)</option>
                  <option value="Custom">Custom (mm)</option>
                </select>
              </label>
              {targetSize === 'Custom' && (
                <>
                  <label className="text-xs font-medium space-y-1">Width (mm)<input type="number" value={customW} onChange={(e) => setCustomW(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums" /></label>
                  <label className="text-xs font-medium space-y-1">Height (mm)<input type="number" value={customH} onChange={(e) => setCustomH(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums" /></label>
                </>
              )}
            </div>
          )}

          {tool.id === 'edit-metadata' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(['title', 'author', 'subject', 'keywords', 'creator'] as const).map((k) => (
                <label key={k} className="text-xs font-medium capitalize space-y-1">
                  {k === 'keywords' ? 'Keywords (comma-separated)' : k}
                  <input value={meta[k]} onChange={(e) => setMeta((m) => ({ ...m, [k]: e.target.value }))} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
                </label>
              ))}
            </div>
          )}

          {tool.id === 'bookmark-pdf' && (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-500">Prepends a clean Table of Contents page indexing your chapters.</p>
              {bookmarks.map((bm, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={bm.title}
                    onChange={(e) => setBookmarks((b) => b.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)))}
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    value={bm.page}
                    onChange={(e) => setBookmarks((b) => b.map((x, idx) => (idx === i ? { ...x, page: Number(e.target.value) || 1 } : x)))}
                    className="w-20 h-9 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm tabular-nums"
                  />
                  <button type="button" onClick={() => setBookmarks((b) => b.filter((_, idx) => idx !== i))} className="p-2 text-slate-400 hover:text-red-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => setBookmarks((b) => [...b, { title: `Section ${b.length + 1}`, page: b.length + 1 }])} className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add bookmark
              </button>
            </div>
          )}

          {tool.id === 'viewer-preferences' && (
            <div className="space-y-3">
              <label className="text-xs font-medium space-y-1 block max-w-xs">
                Initial page layout
                <select value={pageLayout} onChange={(e) => setPageLayout(e.target.value as typeof pageLayout)} className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm block">
                  <option value="SinglePage">Single page</option>
                  <option value="OneColumn">Continuous scrolling</option>
                  <option value="TwoColumnLeft">Two column facing</option>
                  <option value="TwoPageLeft">Two page spread</option>
                </select>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                {[
                  { label: 'Hide toolbar on open', val: hideToolbar, set: setHideToolbar },
                  { label: 'Hide menubar on open', val: hideMenubar, set: setHideMenubar },
                  { label: 'Fit window to page', val: fitWindow, set: setFitWindow },
                  { label: 'Center window on screen', val: centerWindow, set: setCenterWindow },
                  { label: 'Display document title', val: displayDocTitle, set: setDisplayDocTitle },
                ].map((opt) => (
                  <label key={opt.label} className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={opt.val} onChange={(e) => opt.set(e.target.checked)} className="accent-red-600" />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {['remove-metadata', 'flatten-pdf', 'repair-pdf', 'web-optimize', 'pdf-to-pdfa', 'convert-pdf-pdfa', 'print-pdf', 'desktop-printer'].includes(tool.id) && (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {tool.id === 'remove-metadata'
                ? 'Clears Title, Author, Subject, Keywords, Creator, Producer, and creation/modification timestamps from the PDF dictionary.'
                : tool.id === 'flatten-pdf'
                  ? 'Converts interactive AcroForm fields into permanent static page artwork so values cannot be modified.'
                  : tool.id === 'repair-pdf'
                    ? 'Parses the file leniently and rewrites all valid pages into a brand-new cross-reference table and object stream.'
                    : tool.id === 'pdf-to-pdfa' || tool.id === 'convert-pdf-pdfa'
                      ? 'Rebuilds pages with standardized archival metadata and uncompressed object tables suitable for long-term storage.'
                      : 'Optimizes object streams and prepares a clean print-ready PDF. You can also send this page directly to your printer.'}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              disabled={processing}
              onClick={handleRun}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Apply & Download PDF
            </button>
            {(tool.id === 'print-pdf' || tool.id === 'desktop-printer') && (
              <button
                type="button"
                onClick={() => {
                  const url = URL.createObjectURL(files[0]);
                  const frame = document.createElement('iframe');
                  frame.style.display = 'none';
                  frame.src = url;
                  document.body.appendChild(frame);
                  frame.onload = () => {
                    frame.contentWindow?.print();
                    setTimeout(() => {
                      document.body.removeChild(frame);
                      URL.revokeObjectURL(url);
                    }, 3000);
                  };
                }}
                className="px-4 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> Send to Printer
              </button>
            )}
            {status && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</span>}
            {error && <span className="text-xs font-medium text-red-600 dark:text-red-400">{error}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
