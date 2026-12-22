import { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Type,
  Square,
  Highlighter,
  PenTool,
  Trash2,
  Eraser,
  CheckSquare,
  EyeOff,
  Crop,
  ImagePlus,
  Pencil,
} from 'lucide-react';
import { ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { destroyPdfDoc, loadPdfJsDocument } from '../../utils/pdfWorker';
import { cropPdfPages, fileToBytes, generateSamplePdf, renderPageToCanvas, transformPdfVisual } from '../../utils/pdfEngine';
import { downloadBytes, formatBytes, hexToRgbNorm, sanitizeBaseName, uid } from '../../utils/format';

interface CanvasElement {
  id: string;
  page: number; // 0-based
  kind: 'text' | 'rect' | 'highlight' | 'redact' | 'signature' | 'image' | 'field-text' | 'field-check' | 'draw';
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
  text?: string;
  color: string;
  fontSize?: number;
  imageDataUrl?: string;
  points?: Array<{ x: number; y: number }>;
}

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
  onRecord: (inputName: string, outputName: string, inputSize: number, outputSize: number) => void;
}

export function PdfCanvasEditorTool({ tool, initialFiles, onRecord }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [elements, setElements] = useState<CanvasElement[]>([]);
  const [activeMode, setActiveMode] = useState<CanvasElement['kind']>(() => {
    if (tool.id === 'sign-pdf') return 'signature';
    if (tool.id === 'redact-pdf') return 'redact';
    if (tool.id === 'annotate-pdf') return 'highlight';
    if (tool.id === 'make-fillable' || tool.id === 'create-pdf-form') return 'field-text';
    return 'text';
  });
  const [textDraft, setTextDraft] = useState(tool.id === 'annotate-pdf' ? 'Review note: verify figures' : 'Added text');
  const [color, setColor] = useState(tool.id === 'annotate-pdf' ? '#FACC15' : tool.id === 'redact-pdf' ? '#000000' : '#DC2626');
  const [fontSize, setFontSize] = useState(14);
  const [sigDataUrl, setSigDataUrl] = useState<string>('');
  const [uploadedImgUrl, setUploadedImgUrl] = useState<string>('');
  const [typedSig, setTypedSig] = useState('A. Mercer');
  const [cropMargins, setCropMargins] = useState({ top: 5, bottom: 5, left: 5, right: 5 });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Freehand drawing live path
  const [activeStroke, setActiveStroke] = useState<Array<{ x: number; y: number }>>([]);
  const drawingStageRef = useRef(false);

  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingSigRef = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const isCrop = tool.id === 'crop-pdf';
  const isRedact = tool.id === 'redact-pdf';
  const isSign = tool.id === 'sign-pdf';
  const isForm = tool.id === 'make-fillable' || tool.id === 'create-pdf-form' || tool.id === 'fill-out-pdf';

  useEffect(() => {
    let cancelled = false;
    if (!files.length) {
      setPdfPageCount(0);
      setPreviewUrl('');
      return;
    }
    (async () => {
      try {
        const bytes = await fileToBytes(files[0]);
        const doc = await loadPdfJsDocument(bytes);
        if (cancelled) return;
        setPdfPageCount(doc.numPages);
        const safePage = Math.min(pageIdx, doc.numPages - 1);
        const canvas = await renderPageToCanvas(doc, safePage + 1, 1.15);
        if (!cancelled) setPreviewUrl(canvas.toDataURL('image/png'));
        await destroyPdfDoc(doc);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to preview PDF.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [files, pageIdx]);

  const loadSample = async () => {
    const sample = await generateSamplePdf('Editable Document Sample');
    setFiles([sample]);
    setPageIdx(0);
    setElements([]);
  };

  // Convert uploaded image/signature file into PNG dataURL
  const readImageAsPng = async (file: File): Promise<string> => {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error('Invalid image file'));
        i.src = url;
      });
      const c = document.createElement('canvas');
      c.width = Math.min(1000, img.naturalWidth || 400);
      c.height = Math.round(((img.naturalHeight || 200) / (img.naturalWidth || 400)) * c.width);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const handleUploadInsertImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const pngUrl = await readImageAsPng(f);
      setUploadedImgUrl(pngUrl);
      setActiveMode('image');
      setStatus(`Image "${f.name}" loaded. Click anywhere on the page to place it.`);
    } catch {
      setError('Could not read image.');
    }
    e.target.value = '';
  };

  const handleUploadSignature = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const pngUrl = await readImageAsPng(f);
      setSigDataUrl(pngUrl);
      setActiveMode('signature');
      setStatus('Signature image loaded. Click on the page to stamp it.');
    } catch {
      setError('Could not read signature image.');
    }
    e.target.value = '';
  };

  // Signature pad handlers
  const startSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    const r = c.getBoundingClientRect();
    drawingSigRef.current = true;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
  };
  const moveSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingSigRef.current || !sigCanvasRef.current) return;
    const c = sigCanvasRef.current;
    const ctx = c.getContext('2d')!;
    const r = c.getBoundingClientRect();
    ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
    ctx.stroke();
  };
  const endSigDraw = () => {
    drawingSigRef.current = false;
    if (sigCanvasRef.current) setSigDataUrl(sigCanvasRef.current.toDataURL('image/png'));
  };
  const clearSig = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    setSigDataUrl('');
  };
  const generateTypedSignature = () => {
    const c = sigCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.font = 'italic 36px Georgia, serif';
    ctx.fillStyle = '#111827';
    ctx.fillText(typedSig || 'Signature', 20, 62);
    setSigDataUrl(c.toDataURL('image/png'));
  };

  // Stage pointer handlers (supports click placement AND freehand drawing)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isCrop || activeMode !== 'draw' || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    drawingStageRef.current = true;
    setActiveStroke([{ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }]);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawingStageRef.current || activeMode !== 'draw' || !stageRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    setActiveStroke((prev) => [...prev, { x, y }]);
  };

  const handleStagePointerUp = () => {
    if (!drawingStageRef.current) return;
    drawingStageRef.current = false;
    if (activeStroke.length > 1) {
      setElements((prev) => [
        ...prev,
        {
          id: uid('draw'),
          page: pageIdx,
          kind: 'draw',
          xPct: 0,
          yPct: 0,
          wPct: 1,
          hPct: 1,
          color,
          points: activeStroke,
        },
      ]);
    }
    setActiveStroke([]);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isCrop || activeMode === 'draw' || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const xPct = Math.max(0.02, Math.min(0.86, (e.clientX - rect.left) / rect.width));
    const yPct = Math.max(0.02, Math.min(0.92, (e.clientY - rect.top) / rect.height));

    if (activeMode === 'image' && !uploadedImgUrl) {
      setError('Upload an image first using "Upload Image".');
      return;
    }

    if (activeMode === 'signature' && !sigDataUrl) {
      generateTypedSignature();
    }

    const el: CanvasElement = {
      id: uid('el'),
      page: pageIdx,
      kind: activeMode,
      xPct,
      yPct,
      wPct:
        activeMode === 'highlight'
          ? 0.28
          : activeMode === 'redact'
            ? 0.26
            : activeMode === 'signature'
              ? 0.26
              : activeMode === 'image'
                ? 0.28
                : activeMode === 'field-check'
                  ? 0.035
                  : 0.24,
      hPct:
        activeMode === 'highlight'
          ? 0.035
          : activeMode === 'redact'
            ? 0.045
            : activeMode === 'signature'
              ? 0.09
              : activeMode === 'image'
                ? 0.2
                : activeMode === 'field-check'
                  ? 0.028
                  : activeMode === 'rect'
                    ? 0.08
                    : 0.04,
      text: activeMode === 'field-text' ? `field_${elements.length + 1}` : textDraft,
      color,
      fontSize,
      imageDataUrl:
        activeMode === 'signature'
          ? sigDataUrl || sigCanvasRef.current?.toDataURL('image/png')
          : activeMode === 'image'
            ? uploadedImgUrl
            : undefined,
    };
    setElements((prev) => [...prev, el]);
  };

  const handleSave = async () => {
    if (!files.length) return;
    setSaving(true);
    setError(null);
    setStatus(null);
    const base = sanitizeBaseName(files[0].name);

    try {
      let bytes: Uint8Array;
      let outName = `${base}_edited.pdf`;

      if (isCrop) {
        bytes = await cropPdfPages(files[0], cropMargins);
        outName = `${base}_cropped.pdf`;
      } else if (isRedact) {
        const redactMap: Record<number, Array<{ xPct: number; yPct: number; wPct: number; hPct: number }>> = {};
        elements
          .filter((el) => el.kind === 'redact')
          .forEach((el) => {
            redactMap[el.page] = [...(redactMap[el.page] || []), { xPct: el.xPct, yPct: el.yPct, wPct: el.wPct, hPct: el.hPct }];
          });
        bytes = await transformPdfVisual(files[0], { scale: 1.5, quality: 0.85, redactBoxes: redactMap });
        outName = `${base}_redacted.pdf`;
      } else {
        const doc = await PDFDocument.load(await fileToBytes(files[0]), { ignoreEncryption: true });
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const form = doc.getForm();

        for (const el of elements) {
          const page = doc.getPage(el.page);
          if (!page) continue;
          const { width, height } = page.getSize();
          const x = el.xPct * width;
          const w = el.wPct * width;
          const h = el.hPct * height;
          const yTop = height - el.yPct * height;
          const c = hexToRgbNorm(el.color);

          if (el.kind === 'text') {
            page.drawText((el.text || 'Text').replace(/[^\x20-\x7E]/g, ' '), {
              x,
              y: yTop - (el.fontSize || 14),
              size: el.fontSize || 14,
              font,
              color: rgb(c.r, c.g, c.b),
            });
          } else if (el.kind === 'highlight') {
            page.drawRectangle({ x, y: yTop - h, width: w, height: h, color: rgb(c.r, c.g, c.b), opacity: 0.35 });
          } else if (el.kind === 'rect') {
            page.drawRectangle({ x, y: yTop - h, width: w, height: h, borderColor: rgb(c.r, c.g, c.b), borderWidth: 1.8 });
          } else if (el.kind === 'draw' && el.points && el.points.length > 1) {
            for (let i = 1; i < el.points.length; i++) {
              const p0 = el.points[i - 1];
              const p1 = el.points[i];
              page.drawLine({
                start: { x: p0.x * width, y: height - p0.y * height },
                end: { x: p1.x * width, y: height - p1.y * height },
                thickness: 2.2,
                color: rgb(c.r, c.g, c.b),
              });
            }
          } else if ((el.kind === 'signature' || el.kind === 'image') && el.imageDataUrl) {
            const bin = atob(el.imageDataUrl.split(',')[1]);
            const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const img = await doc.embedPng(arr);
            page.drawImage(img, { x, y: yTop - h, width: w, height: h });
          } else if (el.kind === 'field-text') {
            const tf = form.createTextField(el.text || `field_${el.id}`);
            tf.addToPage(page, { x, y: yTop - h, width: w, height: Math.max(18, h) });
          } else if (el.kind === 'field-check') {
            const cb = form.createCheckBox(`check_${el.id}`);
            cb.addToPage(page, { x, y: yTop - h, width: 16, height: 16 });
          }
        }
        bytes = await doc.save();
        outName = isSign ? `${base}_signed.pdf` : isForm ? `${base}_fillable.pdf` : `${base}_edited.pdf`;
      }

      downloadBytes(bytes, outName);
      setStatus(`Saved ${outName} (${formatBytes(bytes.byteLength)}).`);
      onRecord(files[0].name, outName, files[0].size, bytes.byteLength);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save PDF.');
    } finally {
      setSaving(false);
    }
  };

  const pageElements = elements.filter((el) => el.page === pageIdx);

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".pdf"
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setPageIdx(0);
          setElements([]);
        }}
        onLoadSample={loadSample}
        compact={files.length > 0}
        title={files.length ? 'Replace active PDF' : 'Drop a PDF to edit, sign, annotate, draw, or crop'}
      />

      {files.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-[310px_1fr] gap-5">
          {/* Controls rail */}
          <div className="space-y-4 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 h-fit">
            {isCrop ? (
              <div className="space-y-3">
                <p className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Crop className="w-4 h-4 text-red-600" /> Crop Margins (%)
                </p>
                {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
                  <label key={side} className="block text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    <span className="capitalize">{side}: {cropMargins[side]}%</span>
                    <input
                      type="range"
                      min={0}
                      max={30}
                      value={cropMargins[side]}
                      onChange={(e) => setCropMargins((m) => ({ ...m, [side]: Number(e.target.value) }))}
                      className="w-full accent-red-600"
                    />
                  </label>
                ))}
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {activeMode === 'draw' ? 'Drag on the page to draw freehand:' : 'Click on the page to place:'}
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { id: 'text', label: 'Text', icon: Type },
                      { id: 'highlight', label: 'Highlight', icon: Highlighter },
                      { id: 'draw', label: 'Draw Pen', icon: Pencil },
                      { id: 'rect', label: 'Box', icon: Square },
                      { id: 'image', label: 'Add Image', icon: ImagePlus },
                      { id: 'signature', label: 'Signature', icon: PenTool },
                      { id: 'redact', label: 'Redact', icon: EyeOff },
                      { id: 'field-text', label: 'Text Field', icon: Type },
                      { id: 'field-check', label: 'Checkbox', icon: CheckSquare },
                    ].map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveMode(id as CanvasElement['kind'])}
                        className={`px-2.5 py-2 text-xs font-medium rounded-lg border flex items-center gap-1.5 transition-colors ${
                          activeMode === id
                            ? 'bg-red-600 text-white border-red-600'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" /> {label}
                      </button>
                    ))}
                  </div>
                </div>

                {activeMode === 'image' && (
                  <label className="block px-3 py-2 text-center text-xs font-semibold rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                    {uploadedImgUrl ? 'Change uploaded image' : 'Upload image (PNG / JPG)'}
                    <input type="file" accept="image/*" onChange={handleUploadInsertImage} className="hidden" />
                  </label>
                )}

                {(activeMode === 'text' || activeMode === 'field-text') && (
                  <label className="block text-xs text-slate-600 dark:text-slate-300 space-y-1">
                    {activeMode === 'field-text' ? 'Field name' : 'Text to insert'}
                    <input
                      type="text"
                      value={textDraft}
                      onChange={(e) => setTextDraft(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                    />
                  </label>
                )}

                {activeMode !== 'redact' && activeMode !== 'signature' && activeMode !== 'image' && (
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                      Color
                      <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0" />
                    </label>
                    {activeMode === 'text' && (
                      <label className="text-xs text-slate-600 dark:text-slate-300 flex-1">
                        Size ({fontSize}pt)
                        <input type="range" min={8} max={42} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-red-600" />
                      </label>
                    )}
                  </div>
                )}

                {(activeMode === 'signature' || isSign) && (
                  <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Signature pad</p>
                      <label className="text-[11px] font-medium text-red-600 cursor-pointer hover:underline">
                        Upload image
                        <input type="file" accept="image/*" onChange={handleUploadSignature} className="hidden" />
                      </label>
                    </div>
                    <canvas
                      ref={sigCanvasRef}
                      width={260}
                      height={90}
                      onPointerDown={startSigDraw}
                      onPointerMove={moveSigDraw}
                      onPointerUp={endSigDraw}
                      onPointerLeave={endSigDraw}
                      className="w-full h-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-white cursor-crosshair touch-none"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={typedSig}
                        onChange={(e) => setTypedSig(e.target.value)}
                        placeholder="Type name"
                        className="flex-1 h-8 px-2 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                      <button type="button" onClick={generateTypedSignature} className="px-2.5 h-8 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                        Type
                      </button>
                      <button type="button" onClick={clearSig} aria-label="Clear signature" className="px-2 h-8 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
                        <Eraser className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {isRedact && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Redaction rasterizes every page with opaque blackout boxes so underlying text is permanently removed.
                  </p>
                )}

                {elements.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="text-slate-500 tabular-nums">{elements.length} item(s) placed</span>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => setElements((prev) => prev.slice(0, -1))} className="text-slate-600 dark:text-slate-300 hover:underline">
                        Undo
                      </button>
                      <button type="button" onClick={() => setElements([])} className="text-red-600 hover:underline flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Clear
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="w-full py-2.5 text-sm font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-50 inline-flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              {isCrop ? 'Apply Crop & Save PDF' : isRedact ? 'Redact & Export PDF' : 'Save PDF'}
            </button>
            {status && <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{status}</p>}
            {error && <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>}
          </div>

          {/* Interactive PDF Stage */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <button
                type="button"
                disabled={pageIdx <= 0}
                onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                Page {pageIdx + 1} of {pdfPageCount || 1}
              </span>
              <button
                type="button"
                disabled={pageIdx >= pdfPageCount - 1}
                onClick={() => setPageIdx((i) => Math.min(pdfPageCount - 1, i + 1))}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-950 flex justify-center overflow-auto">
              {previewUrl ? (
                <div
                  ref={stageRef}
                  onClick={handleStageClick}
                  onPointerDown={handleStagePointerDown}
                  onPointerMove={handleStagePointerMove}
                  onPointerUp={handleStagePointerUp}
                  onPointerLeave={handleStagePointerUp}
                  className={`relative bg-white shadow-lg select-none inline-block touch-none ${isCrop ? '' : 'cursor-crosshair'}`}
                >
                  <img src={previewUrl} alt={`PDF page ${pageIdx + 1}`} className="max-w-full block pointer-events-none" />

                  {/* Freehand strokes SVG layer */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                    {pageElements
                      .filter((el) => el.kind === 'draw' && el.points)
                      .map((el) => (
                        <polyline
                          key={el.id}
                          fill="none"
                          stroke={el.color}
                          strokeWidth="0.55"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={el.points!.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                        />
                      ))}
                    {activeStroke.length > 1 && (
                      <polyline
                        fill="none"
                        stroke={color}
                        strokeWidth="0.55"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={activeStroke.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
                      />
                    )}
                  </svg>

                  {isCrop && (
                    <div
                      style={{
                        top: `${cropMargins.top}%`,
                        bottom: `${cropMargins.bottom}%`,
                        left: `${cropMargins.left}%`,
                        right: `${cropMargins.right}%`,
                      }}
                      className="absolute border-2 border-dashed border-red-600 bg-red-600/5 pointer-events-none"
                    />
                  )}

                  {pageElements
                    .filter((el) => el.kind !== 'draw')
                    .map((el) => (
                      <div
                        key={el.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setElements((prev) => prev.filter((item) => item.id !== el.id));
                        }}
                        title="Click to remove"
                        style={{
                          left: `${el.xPct * 100}%`,
                          top: `${el.yPct * 100}%`,
                          width: `${el.wPct * 100}%`,
                          height: `${el.hPct * 100}%`,
                        }}
                        className="absolute cursor-pointer hover:ring-2 hover:ring-red-500"
                      >
                        {el.kind === 'text' && (
                          <span style={{ color: el.color, fontSize: `${Math.max(10, (el.fontSize || 14) * 0.85)}px` }} className="font-bold whitespace-nowrap">
                            {el.text}
                          </span>
                        )}
                        {el.kind === 'highlight' && <div style={{ backgroundColor: el.color }} className="w-full h-full opacity-35" />}
                        {el.kind === 'rect' && <div style={{ borderColor: el.color }} className="w-full h-full border-2" />}
                        {el.kind === 'redact' && <div className="w-full h-full bg-black" />}
                        {(el.kind === 'signature' || el.kind === 'image') && el.imageDataUrl && (
                          <img src={el.imageDataUrl} alt={el.kind} className="w-full h-full object-contain" />
                        )}
                        {el.kind === 'field-text' && (
                          <div className="w-full h-full border border-blue-500 bg-blue-500/10 text-[10px] text-blue-700 px-1 flex items-center truncate">
                            {el.text || 'Text Field'}
                          </div>
                        )}
                        {el.kind === 'field-check' && <div className="w-full h-full border-2 border-blue-600 bg-blue-500/10" />}
                      </div>
                    ))}
                </div>
              ) : (
                <div className="py-20 text-xs text-slate-500">Loading page preview…</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
