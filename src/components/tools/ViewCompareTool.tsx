import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Search, Printer, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { PdfMetadataInfo, ToolItem } from '../../types';
import { FileDropzone } from '../FileDropzone';
import { extractPdfTextByPage, fileToBytes, generateSamplePdf, inspectPdfInfo, renderPageToCanvas } from '../../utils/pdfEngine';
import { destroyPdfDoc, loadPdfJsDocument } from '../../utils/pdfWorker';
import { formatBytes } from '../../utils/format';

interface Props {
  tool: ToolItem;
  initialFiles?: File[];
}

export function ViewCompareTool({ tool, initialFiles }: Props) {
  const [files, setFiles] = useState<File[]>(initialFiles || []);
  const [secondFile, setSecondFile] = useState<File[]>([]);
  const [info, setInfo] = useState<PdfMetadataInfo | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1.1);
  const [readerTheme, setReaderTheme] = useState<'light' | 'sepia' | 'dark'>('light');
  const [previewA, setPreviewA] = useState('');
  const [previewB, setPreviewB] = useState('');
  const [textDiff, setTextDiff] = useState<Array<{ line: string; kind: 'same' | 'removed' | 'added' }>>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [searchResults, setSearchResults] = useState<Array<{ file: string; page: number; snippet: string }>>([]);
  const [searching, setSearching] = useState(false);

  const isInfo = tool.id === 'pdf-info';
  const isCheckPdfA = tool.id === 'check-pdfa';
  const isVerifySig = tool.id === 'verify-signatures';
  const isCompare = tool.id === 'compare-pdfs';
  const isSearch = tool.id === 'search-pdfs';

  // Render single page preview for Viewer / Reader / Compare
  useEffect(() => {
    let active = true;
    if (!files.length) {
      setPreviewA('');
      setPageCount(0);
      setInfo(null);
      return;
    }

    (async () => {
      try {
        const meta = await inspectPdfInfo(files[0]);
        if (active) setInfo(meta);

        if (!isInfo && !isCheckPdfA && !isVerifySig && !isSearch) {
          const doc = await loadPdfJsDocument(await fileToBytes(files[0]));
          if (!active) return;
          setPageCount(doc.numPages);
          const safe = Math.min(pageIdx, doc.numPages - 1);
          const canvas = await renderPageToCanvas(doc, safe + 1, zoom);
          if (active) setPreviewA(canvas.toDataURL('image/png'));
          await destroyPdfDoc(doc);
        }
      } catch {
        // ignore unreadable encrypted PDFs
      }
    })();

    return () => {
      active = false;
    };
  }, [files, pageIdx, zoom, isInfo, isCheckPdfA, isVerifySig, isSearch]);

  // Render second PDF & text diff for Compare
  useEffect(() => {
    let active = true;
    if (!isCompare || !secondFile.length) {
      setPreviewB('');
      setTextDiff([]);
      return;
    }
    (async () => {
      try {
        const docB = await loadPdfJsDocument(await fileToBytes(secondFile[0]));
        const safe = Math.min(pageIdx, docB.numPages - 1);
        const canvas = await renderPageToCanvas(docB, safe + 1, zoom);
        if (active) setPreviewB(canvas.toDataURL('image/png'));
        await destroyPdfDoc(docB);

        if (files.length) {
          const [tA, tB] = await Promise.all([extractPdfTextByPage(files[0]), extractPdfTextByPage(secondFile[0])]);
          const linesA = (tA[pageIdx]?.text || '').split('\n');
          const linesB = (tB[pageIdx]?.text || '').split('\n');
          const setA = new Set(linesA);
          const setB = new Set(linesB);
          const diff: Array<{ line: string; kind: 'same' | 'removed' | 'added' }> = [];
          linesA.forEach((l) => diff.push({ line: l, kind: setB.has(l) ? 'same' : 'removed' }));
          linesB.forEach((l) => {
            if (!setA.has(l)) diff.push({ line: l, kind: 'added' });
          });
          if (active) setTextDiff(diff);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [isCompare, files, secondFile, pageIdx, zoom]);

  const runSearch = async () => {
    if (!files.length || !searchTerm.trim()) return;
    setSearching(true);
    const hits: Array<{ file: string; page: number; snippet: string }> = [];
    const needle = matchCase ? searchTerm : searchTerm.toLowerCase();

    for (const f of files) {
      const pages = await extractPdfTextByPage(f);
      for (const p of pages) {
        for (const line of p.text.split('\n')) {
          const hay = matchCase ? line : line.toLowerCase();
          if (hay.includes(needle)) {
            hits.push({ file: f.name, page: p.page, snippet: line });
          }
        }
      }
    }
    setSearchResults(hits);
    setSearching(false);
  };

  const loadSample = async () => {
    const s1 = await generateSamplePdf('Quarterly Operations Brief');
    setFiles([s1]);
    if (isCompare) {
      const s2 = await generateSamplePdf('Quarterly Operations Brief — Revised');
      setSecondFile([s2]);
    }
    if (isSearch) setSearchTerm('EMEA');
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".pdf"
        multiple={isSearch}
        files={files}
        onFilesChange={(next) => {
          setFiles(next);
          setPageIdx(0);
          setSearchResults([]);
        }}
        onLoadSample={loadSample}
        sampleLabel={isCompare ? 'Load 2 sample PDFs to compare' : 'Try sample PDF'}
        compact={files.length > 0}
      />

      {isCompare && (
        <FileDropzone
          accept=".pdf"
          files={secondFile}
          onFilesChange={setSecondFile}
          compact
          title="Drop second PDF to compare against"
        />
      )}

      {/* Search UI */}
      {isSearch && files.length > 0 && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runSearch()}
                placeholder="Search phrase across uploaded PDFs…"
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
            <label className="text-xs flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={matchCase} onChange={(e) => setMatchCase(e.target.checked)} className="accent-red-600" />
              Match case
            </label>
            <button type="button" onClick={runSearch} disabled={searching} className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700">
              {searching ? 'Searching…' : 'Search'}
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
              {searchResults.map((hit, i) => (
                <div key={i} className="py-2.5 text-sm">
                  <div className="text-xs text-slate-500 tabular-nums">
                    {hit.file} · Page {hit.page}
                  </div>
                  <p className="text-slate-800 dark:text-slate-200 mt-0.5">{hit.snippet}</p>
                </div>
              ))}
            </div>
          )}
          {!searching && searchResults.length === 0 && searchTerm && (
            <p className="text-xs text-slate-500">Click Search to scan all pages locally.</p>
          )}
        </div>
      )}

      {/* PDF Info Table */}
      {(isInfo || isCheckPdfA || isVerifySig) && info && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5">
          {isInfo && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div><p className="text-xs text-slate-500">Pages</p><p className="font-mono font-semibold tabular-nums">{info.pageCount}</p></div>
                <div><p className="text-xs text-slate-500">File Size</p><p className="font-mono font-semibold tabular-nums">{formatBytes(info.fileSize)}</p></div>
                <div><p className="text-xs text-slate-500">PDF Version</p><p className="font-mono font-semibold">{info.pdfVersion}</p></div>
                <div><p className="text-xs text-slate-500">Encrypted</p><p className="font-semibold">{info.encrypted ? 'Yes' : 'No'}</p></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-4 border-t border-slate-200 dark:border-slate-800">
                <div><span className="text-slate-500">Title:</span> {info.title || '—'}</div>
                <div><span className="text-slate-500">Author:</span> {info.author || '—'}</div>
                <div><span className="text-slate-500">Subject:</span> {info.subject || '—'}</div>
                <div><span className="text-slate-500">Keywords:</span> {info.keywords || '—'}</div>
                <div><span className="text-slate-500">Creator:</span> {info.creator || '—'}</div>
                <div><span className="text-slate-500">Producer:</span> {info.producer || '—'}</div>
                <div><span className="text-slate-500">Interactive Forms:</span> {info.hasForms ? 'Detected' : 'None'}</div>
                <div><span className="text-slate-500">Embedded Images:</span> {info.hasEmbeddedImages ? 'Detected' : 'None'}</div>
              </div>
              {info.fonts.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Detected Fonts</p>
                  <p className="text-xs font-mono text-slate-600 dark:text-slate-400">{info.fonts.join(' · ')}</p>
                </div>
              )}
              {info.pageDimensions.length > 0 && (
                <div className="overflow-x-auto pt-4 border-t border-slate-200 dark:border-slate-800">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800">
                        <th className="py-1.5">Page</th>
                        <th className="py-1.5">Dimensions (mm)</th>
                        <th className="py-1.5">Points</th>
                        <th className="py-1.5">Orientation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {info.pageDimensions.map((d) => (
                        <tr key={d.page}>
                          <td className="py-1.5 font-mono tabular-nums">{d.page}</td>
                          <td className="py-1.5 font-mono tabular-nums">{d.widthMm} × {d.heightMm} mm</td>
                          <td className="py-1.5 font-mono tabular-nums">{d.widthPt} × {d.heightPt} pt</td>
                          <td className="py-1.5">{d.orientation}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {isCheckPdfA && (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {[
                { label: 'No encryption dictionary', ok: !info.encrypted, detail: info.encrypted ? 'PDF/A forbids encryption.' : 'Unencrypted document.' },
                { label: 'Document title present', ok: Boolean(info.title), detail: info.title || 'Missing Title metadata.' },
                { label: 'Font dictionary detected', ok: info.fonts.length > 0, detail: info.fonts.length ? `${info.fonts.length} font name(s) detected.` : 'Verify font embedding.' },
                { label: 'No interactive AcroForm fields', ok: !info.hasForms, detail: info.hasForms ? 'Flatten forms for archival compliance.' : 'Static page structure.' },
              ].map((check) => (
                <div key={check.label} className="py-3 flex items-start gap-3">
                  {check.ok ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />}
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">{check.label}</p>
                    <p className="text-xs text-slate-500">{check.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {isVerifySig && (
            <div className="flex items-start gap-3">
              {info.hasSignatures ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-slate-900 dark:text-white">
                  {info.hasSignatures ? 'Digital signature markers (/ByteRange & /Sig) detected' : 'No cryptographic PDF signature dictionaries found'}
                </p>
                <p className="text-xs text-slate-500">
                  Browser inspection checks structural markers inside the PDF byte stream. Full X.509 certificate chain revocation checks require a desktop trust store.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Viewer / Reader / Compare Stage */}
      {!isInfo && !isCheckPdfA && !isVerifySig && !isSearch && files.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <div className="flex items-center gap-1.5">
              <button type="button" disabled={pageIdx <= 0} onClick={() => setPageIdx((i) => Math.max(0, i - 1))} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <span className="text-xs font-medium tabular-nums px-2">Page {pageIdx + 1} / {pageCount || 1}</span>
              <button type="button" disabled={pageIdx >= pageCount - 1} onClick={() => setPageIdx((i) => Math.min(pageCount - 1, i + 1))} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
            <div className="flex items-center gap-2">
              {tool.id === 'desktop-reader' && (
                <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs">
                  {(['light', 'sepia', 'dark'] as const).map((m) => (
                    <button key={m} type="button" onClick={() => setReaderTheme(m)} className={`px-2.5 py-1 capitalize ${readerTheme === m ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : ''}`}>
                      {m}
                    </button>
                  ))}
                </div>
              )}
              <button type="button" onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><ZoomOut className="w-4 h-4" /></button>
              <span className="text-xs font-mono tabular-nums">{Math.round(zoom * 100)}%</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(2.2, z + 0.15))} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><ZoomIn className="w-4 h-4" /></button>
              <button
                type="button"
                onClick={() => window.print()}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Print"
              >
                <Printer className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div
            className={`p-5 rounded-xl border border-slate-200 dark:border-slate-800 overflow-auto ${
              readerTheme === 'sepia'
                ? 'bg-[#F4ECD8]'
                : readerTheme === 'dark'
                  ? 'bg-slate-950'
                  : 'bg-slate-200/70 dark:bg-slate-950'
            }`}
          >
            {isCompare && previewB ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">{files[0].name}</p>
                  <img src={previewA} alt="Document A" className="w-full shadow-md rounded bg-white" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">{secondFile[0].name}</p>
                  <img src={previewB} alt="Document B" className="w-full shadow-md rounded bg-white" />
                </div>
              </div>
            ) : (
              previewA && (
                <div className="flex justify-center">
                  <img
                    src={previewA}
                    alt={`Page ${pageIdx + 1}`}
                    style={{ filter: readerTheme === 'dark' ? 'invert(0.92) hue-rotate(180deg)' : readerTheme === 'sepia' ? 'sepia(0.32)' : 'none' }}
                    className="shadow-lg rounded bg-white max-w-full"
                  />
                </div>
              )
            )}
          </div>

          {isCompare && textDiff.length > 0 && (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Line-by-line text comparison (Page {pageIdx + 1})</p>
              <div className="max-h-64 overflow-y-auto font-mono text-xs space-y-0.5">
                {textDiff.map((d, i) => (
                  <div
                    key={i}
                    className={`px-2 py-0.5 rounded ${
                      d.kind === 'removed'
                        ? 'bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                        : d.kind === 'added'
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {d.kind === 'removed' ? '− ' : d.kind === 'added' ? '+ ' : '  '}
                    {d.line}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
