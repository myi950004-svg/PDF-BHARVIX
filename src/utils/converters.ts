import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { createTextDocumentPdf, extractPdfTextByPage, extractPdfPagesAsImagesZip, fileToBytes } from './pdfEngine';
import { convertPdfToDocx, type DocxConversionMode } from './pdfToWord';
import { PAGE_SIZES_PT, sanitizeBaseName } from './format';

/** Load an image File into an HTMLImageElement */
export function loadImageElement(file: File | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isString = typeof file === 'string';
    const url = isString ? file : URL.createObjectURL(file);
    img.onload = () => {
      if (!isString) URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      if (!isString) URL.revokeObjectURL(url);
      reject(new Error('Could not decode image format in this browser.'));
    };
    img.src = url;
  });
}

export async function convertImageFile(
  file: File,
  targetFormat: 'image/jpeg' | 'image/png' | 'image/webp',
  options: { quality?: number; maxWidth?: number; bgColor?: string } = {}
): Promise<{ blob: Blob; width: number; height: number }> {
  const img = await loadImageElement(file);
  const maxW = options.maxWidth && options.maxWidth > 0 ? options.maxWidth : img.naturalWidth || 1200;
  const srcW = img.naturalWidth || 1200;
  const srcH = img.naturalHeight || 900;
  const scale = srcW > maxW ? maxW / srcW : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(srcW * scale));
  canvas.height = Math.max(1, Math.round(srcH * scale));
  const ctx = canvas.getContext('2d')!;
  if (targetFormat === 'image/jpeg') {
    ctx.fillStyle = options.bgColor || '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image export failed'))),
      targetFormat,
      options.quality ?? 0.85
    );
  });
  return { blob, width: canvas.width, height: canvas.height };
}

export async function imagesToPdf(
  files: File[],
  opts: { pageSize: string; orientation: 'auto' | 'portrait' | 'landscape'; marginPt: number; quality?: number }
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (const file of files) {
    const converted = await convertImageFile(file, 'image/jpeg', {
      quality: opts.quality ?? 0.88,
      maxWidth: 2200,
    });
    const jpgBytes = new Uint8Array(await converted.blob.arrayBuffer());
    const img = await doc.embedJpg(jpgBytes);

    let pw = img.width + opts.marginPt * 2;
    let ph = img.height + opts.marginPt * 2;

    if (opts.pageSize !== 'Fit') {
      const [baseW, baseH] = PAGE_SIZES_PT[opts.pageSize] || PAGE_SIZES_PT.A4;
      const isLandscape =
        opts.orientation === 'landscape' || (opts.orientation === 'auto' && img.width > img.height);
      pw = isLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
      ph = isLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
    }

    const page = doc.addPage([pw, ph]);
    const availW = Math.max(20, pw - opts.marginPt * 2);
    const availH = Math.max(20, ph - opts.marginPt * 2);
    const scale = Math.min(availW / img.width, availH / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    page.drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  }
  return doc.save();
}

function stripHtmlToText(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr)[^>]*>/gi, '\n')
    .replace(/<h1[^>]*>/gi, '\n# ')
    .replace(/<h2[^>]*>/gi, '\n## ');
  return (div.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
}

function stripRtfToText(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n')
    .replace(/\\tab/g, '    ')
    .replace(/\{\\[^{}]+\}/g, '')
    .replace(/\\[a-z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

async function extractTextFromZipXml(file: File): Promise<string> {
  const zip = await JSZip.loadAsync(await fileToBytes(file));
  const chunks: string[] = [];
  const entries = Object.keys(zip.files).filter((k) => /\.(xml|xhtml|html)$/i.test(k)).sort();
  for (const name of entries) {
    if (name.includes('styles') || name.includes('rels') || name.includes('theme') || name.includes('settings')) continue;
    const text = await zip.files[name].async('text');
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const extracted = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
    if (extracted.length > 10) chunks.push(extracted);
  }
  return chunks.join('\n\n');
}

export async function anyFileToPdf(
  file: File,
  pageSize: 'A4' | 'Letter' | 'Legal' | 'A3' = 'A4'
): Promise<{ bytes: Uint8Array; method: string }> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  // Images directly to PDF
  if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'tif', 'tiff'].includes(ext) || file.type.startsWith('image/')) {
    const bytes = await imagesToPdf([file], { pageSize, orientation: 'auto', marginPt: 24 });
    return { bytes, method: 'Image layout rendered directly to PDF' };
  }

  // DOCX via Mammoth
  if (ext === 'docx') {
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    const bytes = await createTextDocumentPdf({
      title: sanitizeBaseName(file.name),
      subtitle: `Converted from ${file.name}`,
      body: res.value || 'No text content found in document.',
      pageSize,
    });
    return { bytes, method: 'DOCX parsed with Mammoth and typeset to PDF' };
  }

  // Spreadsheets via SheetJS
  if (['xlsx', 'xls', 'ods', 'csv'].includes(ext)) {
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const sections: string[] = [];
    for (const sheetName of wb.SheetNames.slice(0, 8)) {
      const ws = wb.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(ws);
      sections.push(`# Sheet: ${sheetName}\n${csv.split('\n').map((l) => l.replace(/,/g, '  |  ')).join('\n')}`);
    }
    const bytes = await createTextDocumentPdf({
      title: sanitizeBaseName(file.name),
      subtitle: `Converted from ${file.name} (${wb.SheetNames.length} sheet(s))`,
      body: sections.join('\n\n'),
      pageSize,
    });
    return { bytes, method: 'Spreadsheet sheets parsed and exported to PDF' };
  }

  // ZIP-based office/book formats (PPTX, ODT, ODP, ODG, EPUB)
  if (['pptx', 'odt', 'odp', 'odg', 'epub'].includes(ext)) {
    const text = await extractTextFromZipXml(file);
    const bytes = await createTextDocumentPdf({
      title: sanitizeBaseName(file.name),
      subtitle: `Converted from ${file.name}`,
      body: text || `Binary archive inspected (${file.name}). Text stream was empty.`,
      pageSize,
    });
    return { bytes, method: `${ext.toUpperCase()} XML text extracted and typeset to PDF` };
  }

  // Plain text, Markdown, HTML, RTF, EML
  const raw = await file.text();
  let body = raw;
  let method = 'Text document converted to PDF';
  if (ext === 'html' || ext === 'htm') {
    body = stripHtmlToText(raw);
    method = 'HTML markup stripped & formatted to PDF';
  } else if (ext === 'rtf') {
    body = stripRtfToText(raw);
    method = 'RTF tags parsed & typeset to PDF';
  } else if (ext === 'eml') {
    body = raw.replace(/\r\n/g, '\n').split('\n\n').slice(0, 20).join('\n\n');
    method = 'Email headers & message body formatted to PDF';
  }

  const bytes = await createTextDocumentPdf({
    title: sanitizeBaseName(file.name),
    subtitle: `Converted from ${file.name}`,
    body: body || `No readable text detected in ${file.name}.`,
    pageSize,
  });
  return { bytes, method };
}

export async function convertPdfToFormat(
  file: File,
  targetExt: string,
  scale = 1.6,
  options: { docxMode?: DocxConversionMode; onProgress?: (pct: number) => void } = {}
): Promise<{ blob: Blob; filename: string; previewText?: string; images?: Array<{ name: string; dataUrl: string; page: number }> }> {
  const base = sanitizeBaseName(file.name);
  const ext = targetExt.toLowerCase();

  if (['images', 'jpg', 'png', 'svg', 'tiff'].includes(ext)) {
    const fmt = ext === 'jpg' ? 'jpg' : ext === 'svg' ? 'svg' : 'png';
    const { blob, images } = await extractPdfPagesAsImagesZip(file, fmt, scale);
    return { blob, filename: `${base}_${ext}.zip`, images };
  }

  if (ext === 'word' || ext === 'doc' || ext === 'docx' || ext === 'odt') {
    const res = await convertPdfToDocx(file, options.docxMode || 'exact-visual', scale, options.onProgress);
    const outExt = ext === 'odt' ? 'docx' : 'docx';
    return {
      blob: res.blob,
      filename: `${base}.${outExt}`,
      previewText: res.previewText || undefined,
      images: res.images,
    };
  }

  const pages = await extractPdfTextByPage(file);
  const fullText = pages.map((p) => `--- Page ${p.page} ---\n${p.text}`).join('\n\n');

  if (ext === 'txt' || ext === 'text') {
    return { blob: new Blob([fullText], { type: 'text/plain;charset=utf-8' }), filename: `${base}.txt`, previewText: fullText };
  }

  if (ext === 'md' || ext === 'markdown') {
    const md = pages.map((p) => `## Page ${p.page}\n\n${p.text}`).join('\n\n---\n\n');
    return { blob: new Blob([md], { type: 'text/markdown;charset=utf-8' }), filename: `${base}.md`, previewText: md };
  }

  if (ext === 'html') {
    const bodyHtml = pages
      .map((p) => `<section style="margin-bottom:32px;padding:24px;border:1px solid #e5e7eb;border-radius:8px;"><h2>Page ${p.page}</h2><pre style="white-space:pre-wrap;font-family:inherit;">${escapeHtml(p.text)}</pre></section>`)
      .join('\n');
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(base)}</title></head><body style="max-width:860px;margin:40px auto;font-family:system-ui,sans-serif;line-height:1.6;"><h1>${escapeHtml(base)}</h1>${bodyHtml}</body></html>`;
    return { blob: new Blob([html], { type: 'text/html;charset=utf-8' }), filename: `${base}.html`, previewText: fullText };
  }

  if (ext === 'rtf') {
    const rtfBody = pages
      .map((p) => `{\\b Page ${p.page}}\\par ${p.text.replace(/\\/g, '\\\\').replace(/[{}]/g, '').replace(/\n/g, '\\par ')}`)
      .join('\\par\\par ');
    const rtf = `{\\rtf1\\ansi\\deff0 ${rtfBody}}`;
    return { blob: new Blob([rtf], { type: 'application/rtf' }), filename: `${base}.rtf`, previewText: fullText };
  }

  if (ext === 'excel' || ext === 'xlsx' || ext === 'ods' || ext === 'csv') {
    const wb = XLSX.utils.book_new();
    const allRows: string[][] = [];
    pages.forEach((p) => {
      const sheetRows = p.rows.length ? p.rows : [['(No text detected on page)']];
      allRows.push([`Page ${p.page}`], ...sheetRows, []);
      const ws = XLSX.utils.aoa_to_sheet(sheetRows);
      XLSX.utils.book_append_sheet(wb, ws, `Page_${p.page}`.slice(0, 31));
    });
    if (ext === 'csv') {
      const csv = allRows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
      return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename: `${base}.csv`, previewText: csv };
    }
    const outBook = XLSX.write(wb, { type: 'array', bookType: ext === 'ods' ? 'ods' : 'xlsx' });
    return {
      blob: new Blob([outBook], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      filename: `${base}.${ext === 'ods' ? 'ods' : 'xlsx'}`,
      previewText: fullText,
    };
  }

  if (ext === 'json') {
    const payload = JSON.stringify({ fileName: file.name, pageCount: pages.length, pages }, null, 2);
    return { blob: new Blob([payload], { type: 'application/json' }), filename: `${base}.json`, previewText: payload };
  }

  if (ext === 'epub') {
    const zip = new JSZip();
    zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
    zip.file(
      'META-INF/container.xml',
      `<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`
    );
    const manifest = pages.map((p) => `<item id="p${p.page}" href="page${p.page}.xhtml" media-type="application/xhtml+xml"/>`).join('');
    const spine = pages.map((p) => `<itemref idref="p${p.page}"/>`).join('');
    zip.file(
      'OEBPS/content.opf',
      `<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="uid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${escapeHtml(base)}</dc:title><dc:language>en</dc:language></metadata><manifest>${manifest}</manifest><spine>${spine}</spine></package>`
    );
    pages.forEach((p) => {
      zip.file(
        `OEBPS/page${p.page}.xhtml`,
        `<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Page ${p.page}</title></head><body><h2>Page ${p.page}</h2>${p.text.split('\n').map((l) => `<p>${escapeHtml(l)}</p>`).join('')}</body></html>`
      );
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    return { blob, filename: `${base}.epub`, previewText: fullText };
  }

  if (ext === 'pptx' || ext === 'powerpoint' || ext === 'odp') {
    const { blob, images } = await extractPdfPagesAsImagesZip(file, 'png', 1.3);
    // Bundle an HTML slide deck + slide images in zip
    const deckZip = await JSZip.loadAsync(blob);
    const slidesHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(base)} Slides</title></head><body style="background:#111;color:#fff;font-family:system-ui;margin:0;">${images
      .map((im) => `<div style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;page-break-after:always;"><img src="${im.name}" style="max-width:100%;max-height:92vh;box-shadow:0 20px 60px rgba(0,0,0,.5);"/></div>`)
      .join('')}</body></html>`;
    deckZip.file(`${base}_slides.html`, slidesHtml);
    const outBlob = await deckZip.generateAsync({ type: 'blob' });
    return { blob: outBlob, filename: `${base}_slides.zip`, images, previewText: fullText };
  }

  // Fallback text export
  return { blob: new Blob([fullText], { type: 'text/plain;charset=utf-8' }), filename: `${base}.txt`, previewText: fullText };
}

function escapeHtml(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
