import { useState } from 'react';
import { Download, Loader2, Copy, Check } from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { convertPdfToFormat } from '../../utils/converters';
import type { DocxConversionMode } from '../../utils/pdfToWord';
import { generateSamplePdf } from '../../utils/pdfEngine';
import { downloadBlob, formatBytes } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

function defaultFormatFromTool(toolId: string): string {
  if (toolId === 'extract-images') return 'png';
  if (toolId === 'copy-from-pdf') return 'csv';
  const map: Record<string, string> = {
    'pdf-to-word': 'docx',
    'pdf-to-docx': 'docx',
    'pdf-to-powerpoint': 'pptx',
    'pdf-to-pptx': 'pptx',
    'pdf-to-excel': 'xlsx',
    'pdf-to-xlsx': 'xlsx',
    'pdf-to-ods': 'ods',
    'pdf-to-odp': 'odp',
    'pdf-to-odt': 'odt',
    'pdf-to-images': 'png',
    'pdf-to-jpg': 'jpg',
    'pdf-to-png': 'png',
    'pdf-to-svg': 'svg',
    'pdf-to-tiff': 'tiff',
    'pdf-to-text': 'txt',
    'pdf-to-rtf': 'rtf',
    'pdf-to-epub': 'epub',
    'pdf-to-html': 'html',
    'pdf-to-markdown': 'md',
  };
  return map[toolId] || 'png';
}

export function ConvertFromPdfTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [target, setTarget] = useState(() => defaultFormatFromTool(tool.id));
  const [docxMode, setDocxMode] = useState<DocxConversionMode>('exact-visual');
  const [scale, setScale] = useState(2.0);
  const [progress, setProgress] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [lastOutput, setLastOutput] = useState<{ blob: Blob; filename: string } | null>(null);
  const [previewText, setPreviewText] = useState('');
  const [images, setImages] = useState<Array<{ name: string; dataUrl: string; page: number }>>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isWord = ['word', 'doc', 'docx'].includes(target);
  const isImageExport = ['png', 'jpg', 'svg', 'tiff', 'pptx'].includes(target);

  const handleConvert = async () => {
    if (!files.length) return;
    setProcessing(true);
    setProgress(0);
    setError(null);
    setStatus(null);
    setImages([]);
    setPreviewText('');
    setLastOutput(null);

    try {
      const res = await convertPdfToFormat(files[0], target, scale, {
        docxMode,
        onProgress: setProgress,
      });
      setLastOutput({ blob: res.blob, filename: res.filename });
      downloadBlob(res.blob, res.filename);
      setStatus(`Exported ${res.filename} (${formatBytes(res.blob.size)}).`);
      if (res.previewText) setPreviewText(res.previewText);
      if (res.images) setImages(res.images);
      onRecord(files[0].name, res.filename, files[0].size, res.blob.size);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Conversion failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <FileDropzone
        accept=".pdf"
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setLastOutput(null);
          setImages([]);
          setPreviewText('');
          setStatus(null);
        }}
        onLoadSample={async () => setFiles([await generateSamplePdf('Export Format Sample')])}
        compact={files.length > 0}
      />

      {files.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
              Output format
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
              >
                <option value="docx">Word (.docx — Real OOXML)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="csv">CSV table (.csv)</option>
                <option value="json">Structured JSON (.json)</option>
                <option value="pptx">PowerPoint / Slide Deck (.zip)</option>
                <option value="png">PNG Images (.zip)</option>
                <option value="jpg">JPG Images (.zip)</option>
                <option value="svg">SVG Pages (.zip)</option>
                <option value="txt">Plain Text (.txt)</option>
                <option value="md">Markdown (.md)</option>
                <option value="html">HTML Web Page (.html)</option>
                <option value="rtf">Rich Text (.rtf)</option>
                <option value="epub">E-Book (.epub)</option>
              </select>
            </label>

            {(isImageExport || (isWord && docxMode === 'exact-visual')) && (
              <label className="text-xs font-medium text-slate-600 dark:text-slate-300 space-y-1">
                Render quality: <span className="font-mono tabular-nums">{Math.round(scale * 72)} DPI</span>
                <input
                  type="range"
                  min={1.4}
                  max={2.6}
                  step={0.2}
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="w-full accent-red-600 mt-2"
                />
              </label>
            )}
          </div>

          {isWord && (
            <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Word layout fidelity mode</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    id: 'exact-visual' as const,
                    title: 'Exact Layout (Same as PDF)',
                    desc: 'Locks exact PDF page size, margins (0), orientation & page breaks so every Word page looks 1:1 identical to your PDF — best for Hindi, tables, charts & forms.',
                  },
                  {
                    id: 'editable-layout' as const,
                    title: 'Editable Layout (Tables + Fonts)',
                    desc: 'Reconstructs real editable Word text, headings, bold weight, column grids & spacing inside matching page dimensions with locked page breaks.',
                  },
                  {
                    id: 'editable-flow' as const,
                    title: 'Clean Editable Text',
                    desc: 'Simple flowing paragraphs and headings ideal when you want to rewrite content freely.',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDocxMode(opt.id)}
                    className={`text-left p-3.5 rounded-xl border transition-colors ${
                      docxMode === opt.id
                        ? 'border-red-600 bg-red-50/70 dark:bg-red-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <p className={`text-xs font-semibold ${docxMode === opt.id ? 'text-red-700 dark:text-red-300' : 'text-slate-900 dark:text-white'}`}>
                      {opt.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {processing && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-slate-500 tabular-nums">
                <span>Converting pages locally…</span>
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
              onClick={handleConvert}
              className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
            >
              {processing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isWord ? 'Convert to .DOCX & Download' : 'Convert & Download'}
            </button>

            {lastOutput && (
              <button
                type="button"
                onClick={() => downloadBlob(lastOutput.blob, lastOutput.filename)}
                className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Download again ({formatBytes(lastOutput.blob.size)})
              </button>
            )}

            {status && <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</span>}
            {error && <span className="text-xs font-medium text-red-600">{error}</span>}
          </div>

          {images.length > 0 && (
            <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {isWord ? 'Matched Word page preview (1:1 PDF page breaks)' : 'Exported page images'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {images.map((im) => (
                  <a
                    key={im.name}
                    href={im.dataUrl}
                    download={im.name}
                    className="block rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden hover:border-red-500 transition-colors bg-white"
                  >
                    <img src={im.dataUrl} alt={im.name} className="w-full aspect-[3/4] object-contain bg-slate-50" />
                    <p className="px-2 py-1.5 text-[11px] truncate text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900">
                      Page {im.page} · {im.name}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}

          {previewText && (
            <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Extracted content preview</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(previewText);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }}
                  className="text-xs font-medium inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-red-600"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy all'}
                </button>
              </div>
              <pre className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono max-h-64 overflow-auto whitespace-pre-wrap">
                {previewText}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
