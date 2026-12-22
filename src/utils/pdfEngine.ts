import { PDFDocument, StandardFonts, rgb, degrees, PDFName, PDFDict, PDFNumber } from 'pdf-lib';
import JSZip from 'jszip';
import { destroyPdfDoc, loadPdfJsDocument } from './pdfWorker';
import { hexToRgbNorm, PAGE_SIZES_PT, sanitizeBaseName } from './format';
import { PageThumbnailItem, PdfMetadataInfo } from '../types';

export async function fileToBytes(file: File): Promise<Uint8Array> {
  const buf = await file.arrayBuffer();
  return new Uint8Array(buf);
}

/** Generate a polished 3-page sample PDF so users can try any tool immediately without hunting for a file */
export async function generateSamplePdf(title = 'Quarterly Operations Brief'): Promise<File> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);

  doc.setTitle(title);
  doc.setAuthor('DocuBox Sample Studio');
  doc.setSubject('Sample Multi-Page PDF Document');
  doc.setKeywords(['sample', 'report', 'docubox', 'operations']);
  doc.setCreator('DocuBox PDF');
  doc.setProducer('DocuBox PDF Engine');

  // Page 1 — Executive Cover & Summary
  const p1 = doc.addPage(PAGE_SIZES_PT.A4);
  const { width, height } = p1.getSize();
  p1.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: rgb(0.11, 0.14, 0.19) });
  p1.drawRectangle({ x: 0, y: height - 114, width, height: 4, color: rgb(0.86, 0.15, 0.15) });
  p1.drawText('DOCUBOX SAMPLE REPORT', { x: 48, y: height - 48, size: 10, font: fontBold, color: rgb(0.85, 0.87, 0.9) });
  p1.drawText(title, { x: 48, y: height - 78, size: 22, font: fontBold, color: rgb(1, 1, 1) });

  p1.drawText('1. Executive Summary', { x: 48, y: height - 165, size: 15, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  const body1 = [
    'This multi-page sample PDF is generated locally in your browser so you can test merging,',
    'splitting, rotating, compressing, watermarking, redacting, signing, comparing, and',
    'converting documents right away with zero external uploads.',
    '',
    'Key Highlights — Q4 2026:',
    '  • Total documents processed locally: 14,820 files',
    '  • Average compression savings: 58.4% reduction',
    '  • Standard compliance rate: 99.2% PDF/A ready',
    '  • Turnaround time per batch: 1.4 seconds median',
  ];
  let y = height - 196;
  for (const line of body1) {
    p1.drawText(line, { x: 48, y, size: 10.5, font: fontReg, color: rgb(0.24, 0.27, 0.32) });
    y -= 17;
  }

  // Table on Page 1
  const tableTop = y - 24;
  p1.drawText('Regional Performance Summary', { x: 48, y: tableTop + 18, size: 13, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  const rows = [
    ['Region', 'Documents', 'Avg Size', 'Savings', 'Status'],
    ['EMEA North', '4,120', '2.4 MB', '61%', 'Verified'],
    ['APAC South', '3,890', '1.9 MB', '54%', 'Verified'],
    ['Americas East', '4,510', '3.1 MB', '63%', 'Verified'],
    ['DACH Central', '2,300', '2.0 MB', '56%', 'Review'],
  ];
  const colX = [48, 178, 275, 365, 455];
  rows.forEach((row, rIdx) => {
    const ry = tableTop - rIdx * 28;
    p1.drawRectangle({
      x: 48,
      y: ry - 18,
      width: 500,
      height: 28,
      color: rIdx === 0 ? rgb(0.93, 0.94, 0.96) : rIdx % 2 === 0 ? rgb(0.98, 0.98, 0.99) : rgb(1, 1, 1),
      borderColor: rgb(0.84, 0.86, 0.89),
      borderWidth: 0.7,
    });
    row.forEach((cell, cIdx) => {
      p1.drawText(cell, {
        x: colX[cIdx] + 8,
        y: ry - 8,
        size: 9.5,
        font: rIdx === 0 ? fontBold : fontReg,
        color: rgb(0.15, 0.18, 0.23),
      });
    });
  });

  // Mini bar chart
  const chartY = tableTop - 210;
  p1.drawText('Monthly Document Volume (Thousands)', { x: 48, y: chartY + 90, size: 12, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  const bars = [
    { m: 'Jul', v: 32 },
    { m: 'Aug', v: 46 },
    { m: 'Sep', v: 58 },
    { m: 'Oct', v: 49 },
    { m: 'Nov', v: 64 },
    { m: 'Dec', v: 72 },
  ];
  bars.forEach((b, i) => {
    const bx = 56 + i * 78;
    const bh = b.v * 0.95;
    p1.drawRectangle({ x: bx, y: chartY, width: 42, height: bh, color: i === 5 ? rgb(0.86, 0.15, 0.15) : rgb(0.2, 0.27, 0.36) });
    p1.drawText(b.m, { x: bx + 11, y: chartY - 14, size: 9, font: fontReg, color: rgb(0.35, 0.39, 0.45) });
    p1.drawText(`${b.v}k`, { x: bx + 10, y: chartY + bh + 5, size: 8.5, font: fontBold, color: rgb(0.2, 0.24, 0.3) });
  });
  p1.drawText('Page 1 of 3 · Sample PDF generated locally', { x: 48, y: 36, size: 8.5, font: fontReg, color: rgb(0.5, 0.54, 0.6) });

  // Page 2 — Invoice & Confidential Example
  const p2 = doc.addPage(PAGE_SIZES_PT.A4);
  p2.drawText('2. Invoice & Compliance Sample', { x: 48, y: height - 64, size: 16, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  p2.drawLine({ start: { x: 48, y: height - 74 }, end: { x: width - 48, y: height - 74 }, thickness: 1, color: rgb(0.86, 0.15, 0.15) });
  const lines2 = [
    'Invoice Number: INV-2026-1042',
    'Invoice Date: 2026-12-15',
    'Supplier: Nordik Print Solutions GmbH',
    'Customer: Metro Archive Systems Ltd.',
    'Currency: EUR',
    'Tax Rate: 19%',
    'Subtotal: 1,250.00',
    'Tax Amount: 237.50',
    'Total Amount: 1,487.50',
    '',
    'Confidential Test Notice (Try Redact PDF on this line):',
    'Account Contact: alex.mercer@example-company.org | Ref ID: SEC-9942-ALPHA',
    '',
    'You can also open this document in Sign PDF, Annotate PDF, Add Watermark,',
    'Search in PDFs, Compare PDFs, or Convert from PDF to Word / Excel / Images.',
  ];
  let y2 = height - 110;
  for (const line of lines2) {
    p2.drawText(line, { x: 48, y: y2, size: 11, font: fontReg, color: rgb(0.22, 0.25, 0.3) });
    y2 -= 20;
  }
  p2.drawRectangle({ x: 48, y: 260, width: width - 96, height: 120, color: rgb(0.96, 0.97, 0.98), borderColor: rgb(0.82, 0.84, 0.88), borderWidth: 1 });
  p2.drawText('Approval Signature Box', { x: 64, y: 356, size: 10, font: fontBold, color: rgb(0.35, 0.39, 0.45) });
  p2.drawLine({ start: { x: 64, y: 292 }, end: { x: 260, y: 292 }, thickness: 0.8, color: rgb(0.55, 0.59, 0.65) });
  p2.drawText('Authorized Signatory', { x: 64, y: 278, size: 8.5, font: fontReg, color: rgb(0.5, 0.54, 0.6) });
  p2.drawLine({ start: { x: 320, y: 292 }, end: { x: 490, y: 292 }, thickness: 0.8, color: rgb(0.55, 0.59, 0.65) });
  p2.drawText('Date (YYYY-MM-DD)', { x: 320, y: 278, size: 8.5, font: fontReg, color: rgb(0.5, 0.54, 0.6) });
  p2.drawText('Page 2 of 3 · Sample PDF generated locally', { x: 48, y: 36, size: 8.5, font: fontReg, color: rgb(0.5, 0.54, 0.6) });

  // Page 3 — Checklist & Appendix
  const p3 = doc.addPage(PAGE_SIZES_PT.A4);
  p3.drawText('3. Appendix & Verification Checklist', { x: 48, y: height - 64, size: 16, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  p3.drawLine({ start: { x: 48, y: height - 74 }, end: { x: width - 48, y: height - 74 }, thickness: 1, color: rgb(0.84, 0.86, 0.89) });
  const items = [
    'All PDF pages verified for clean media dimensions (A4: 210 × 297 mm).',
    'Standard embedded Helvetica fonts present for reliable cross-platform viewing.',
    'Document metadata populated (Title, Author, Subject, Keywords).',
    'Ready for archival formatting, imposition, booklet printing, or N-up layout.',
    'Test Search in PDFs using keywords: "EMEA", "INV-2026-1042", or "archival".',
  ];
  let y3 = height - 115;
  for (const item of items) {
    p3.drawRectangle({ x: 48, y: y3 - 1, width: 11, height: 11, borderColor: rgb(0.86, 0.15, 0.15), borderWidth: 1.2 });
    p3.drawText(item, { x: 68, y: y3, size: 10.5, font: fontReg, color: rgb(0.24, 0.27, 0.32) });
    y3 -= 28;
  }
  p3.drawText('Page 3 of 3 · Sample PDF generated locally', { x: 48, y: 36, size: 8.5, font: fontReg, color: rgb(0.5, 0.54, 0.6) });

  const bytes = await doc.save();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new File([copy], `${sanitizeBaseName(title)}.pdf`, { type: 'application/pdf' });
}

export async function renderPageToCanvas(
  pdfDoc: Awaited<ReturnType<typeof loadPdfJsDocument>>,
  pageNumber1Based: number,
  scale = 1.2
): Promise<HTMLCanvasElement> {
  const page = await pdfDoc.getPage(pageNumber1Based);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not acquire 2D canvas context');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport, canvas } as unknown as Parameters<typeof page.render>[0]).promise;
  return canvas;
}

export async function renderPdfThumbnails(files: File[], scale = 0.42): Promise<PageThumbnailItem[]> {
  const items: PageThumbnailItem[] = [];
  for (let fIdx = 0; fIdx < files.length; fIdx++) {
    const file = files[fIdx];
    const bytes = await fileToBytes(file);
    const pdfDoc = await loadPdfJsDocument(bytes);
    for (let p = 1; p <= pdfDoc.numPages; p++) {
      const canvas = await renderPageToCanvas(pdfDoc, p, scale);
      const page = await pdfDoc.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      items.push({
        id: `f${fIdx}_p${p}_${Math.random().toString(36).slice(2, 6)}`,
        sourceFileIndex: fIdx,
        sourceFileName: file.name,
        pageIndex: p - 1,
        rotation: 0,
        selected: true,
        thumbnailUrl: canvas.toDataURL('image/jpeg', 0.78),
        width: vp.width,
        height: vp.height,
      });
    }
    await destroyPdfDoc(pdfDoc);
  }
  return items;
}

export async function mergePdfFiles(files: File[]): Promise<Uint8Array> {
  const merged = await PDFDocument.create();
  for (const file of files) {
    const srcBytes = await fileToBytes(file);
    const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
    const pages = await merged.copyPages(src, src.getPageIndices());
    pages.forEach((p) => merged.addPage(p));
  }
  return merged.save();
}

export async function assembleFromThumbnails(files: File[], items: PageThumbnailItem[]): Promise<Uint8Array> {
  const loadedDocs: PDFDocument[] = [];
  for (const f of files) {
    loadedDocs.push(await PDFDocument.load(await fileToBytes(f), { ignoreEncryption: true }));
  }
  const out = await PDFDocument.create();
  for (const item of items) {
    const src = loadedDocs[item.sourceFileIndex];
    if (!src) continue;
    const [copied] = await out.copyPages(src, [item.pageIndex]);
    if (item.rotation) {
      const current = copied.getRotation().angle;
      copied.setRotation(degrees((current + item.rotation) % 360));
    }
    out.addPage(copied);
  }
  return out.save();
}

export async function splitPdfToZip(
  file: File,
  mode: 'each' | 'every-n' | 'ranges' | 'even-odd',
  options: { everyN?: number; rangesText?: string }
): Promise<{ blob: Blob; count: number }> {
  const src = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const total = src.getPageCount();
  const base = sanitizeBaseName(file.name);
  const zip = new JSZip();
  let count = 0;

  const saveSubset = async (indices: number[], name: string) => {
    if (!indices.length) return;
    const doc = await PDFDocument.create();
    const pages = await doc.copyPages(src, indices);
    pages.forEach((p) => doc.addPage(p));
    const bytes = await doc.save();
    zip.file(name, bytes);
    count++;
  };

  if (mode === 'each') {
    for (let i = 0; i < total; i++) {
      await saveSubset([i], `${base}_page_${i + 1}.pdf`);
    }
  } else if (mode === 'every-n') {
    const n = Math.max(1, options.everyN || 2);
    let part = 1;
    for (let i = 0; i < total; i += n) {
      const idxs: number[] = [];
      for (let j = i; j < Math.min(total, i + n); j++) idxs.push(j);
      await saveSubset(idxs, `${base}_part_${part++}.pdf`);
    }
  } else if (mode === 'even-odd') {
    const odd = Array.from({ length: total }, (_, i) => i).filter((i) => i % 2 === 0);
    const even = Array.from({ length: total }, (_, i) => i).filter((i) => i % 2 === 1);
    await saveSubset(odd, `${base}_odd_pages.pdf`);
    await saveSubset(even, `${base}_even_pages.pdf`);
  } else {
    const groups = (options.rangesText || `1-${total}`).split(';').map((g) => g.trim()).filter(Boolean);
    let part = 1;
    for (const grp of groups) {
      const idxs = new Set<number>();
      for (const token of grp.split(',')) {
        const t = token.trim();
        if (t.includes('-')) {
          const [a, b] = t.split('-').map((x) => parseInt(x.trim(), 10));
          if (!Number.isNaN(a) && !Number.isNaN(b)) {
            for (let p = Math.max(1, Math.min(a, b)); p <= Math.min(total, Math.max(a, b)); p++) idxs.add(p - 1);
          }
        } else {
          const p = parseInt(t, 10);
          if (!Number.isNaN(p) && p >= 1 && p <= total) idxs.add(p - 1);
        }
      }
      await saveSubset(Array.from(idxs).sort((a, b) => a - b), `${base}_split_${part++}.pdf`);
    }
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, count };
}

export async function halvePdfPages(file: File, direction: 'vertical' | 'horizontal' = 'vertical'): Promise<Uint8Array> {
  const src = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const out = await PDFDocument.create();
  for (let i = 0; i < src.getPageCount(); i++) {
    const orig = src.getPage(i);
    const { width, height } = orig.getSize();
    const [half1] = await out.copyPages(src, [i]);
    const [half2] = await out.copyPages(src, [i]);
    if (direction === 'vertical') {
      half1.setCropBox(0, 0, width / 2, height);
      half1.setMediaBox(0, 0, width / 2, height);
      half2.setCropBox(width / 2, 0, width / 2, height);
      half2.setMediaBox(width / 2, 0, width / 2, height);
    } else {
      half1.setCropBox(0, height / 2, width, height / 2);
      half1.setMediaBox(0, height / 2, width, height / 2);
      half2.setCropBox(0, 0, width, height / 2);
      half2.setMediaBox(0, 0, width, height / 2);
    }
    out.addPage(half1);
    out.addPage(half2);
  }
  return out.save();
}

export async function createNUpPdf(
  file: File,
  pagesPerSheet: 2 | 4 | 9 | 16,
  landscape = true
): Promise<Uint8Array> {
  const src = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const embedded = await PDFDocument.create();
  const copiedIndices = src.getPageIndices();
  const embeddedPages = await embedded.embedPdf(await fileToBytes(file), copiedIndices);

  const cols = pagesPerSheet === 2 ? 2 : Math.sqrt(pagesPerSheet);
  const rows = pagesPerSheet === 2 ? 1 : Math.sqrt(pagesPerSheet);
  const sheetW = landscape ? 841.89 : 595.28;
  const sheetH = landscape ? 595.28 : 841.89;
  const margin = 20;
  const cellW = (sheetW - margin * (cols + 1)) / cols;
  const cellH = (sheetH - margin * (rows + 1)) / rows;

  for (let i = 0; i < embeddedPages.length; i += pagesPerSheet) {
    const sheet = embedded.addPage([sheetW, sheetH]);
    for (let slot = 0; slot < pagesPerSheet; slot++) {
      const ep = embeddedPages[i + slot];
      if (!ep) break;
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const scale = Math.min(cellW / ep.width, cellH / ep.height);
      const w = ep.width * scale;
      const h = ep.height * scale;
      const x = margin + col * (cellW + margin) + (cellW - w) / 2;
      const y = sheetH - margin - (row + 1) * cellH - row * margin + (cellH - h) / 2;
      sheet.drawPage(ep, { x, y, width: w, height: h });
      sheet.drawRectangle({ x, y, width: w, height: h, borderColor: rgb(0.85, 0.87, 0.9), borderWidth: 0.5 });
    }
  }
  return embedded.save();
}

export async function createBookletPdf(file: File): Promise<Uint8Array> {
  const bytes = await fileToBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const total = src.getPageCount();
  const padded = Math.ceil(total / 4) * 4;
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(bytes, src.getPageIndices());

  const sheetW = 841.89;
  const sheetH = 595.28;
  const halfW = sheetW / 2 - 18;
  const availH = sheetH - 28;

  const drawSlot = (sheet: ReturnType<PDFDocument['addPage']>, idx1: number, right: boolean) => {
    if (idx1 < 1 || idx1 > total) return;
    const ep = embedded[idx1 - 1];
    const scale = Math.min(halfW / ep.width, availH / ep.height);
    const w = ep.width * scale;
    const h = ep.height * scale;
    const x = right ? sheetW / 2 + (halfW - w) / 2 + 6 : (halfW - w) / 2 + 12;
    const y = (sheetH - h) / 2;
    sheet.drawPage(ep, { x, y, width: w, height: h });
  };

  for (let i = 0; i < padded / 4; i++) {
    const front = out.addPage([sheetW, sheetH]);
    drawSlot(front, padded - 2 * i, false);
    drawSlot(front, 1 + 2 * i, true);
    front.drawLine({ start: { x: sheetW / 2, y: 12 }, end: { x: sheetW / 2, y: sheetH - 12 }, thickness: 0.5, dashArray: [4, 4], color: rgb(0.7, 0.72, 0.76) });

    const back = out.addPage([sheetW, sheetH]);
    drawSlot(back, 2 + 2 * i, false);
    drawSlot(back, padded - 1 - 2 * i, true);
    back.drawLine({ start: { x: sheetW / 2, y: 12 }, end: { x: sheetW / 2, y: sheetH - 12 }, thickness: 0.5, dashArray: [4, 4], color: rgb(0.7, 0.72, 0.76) });
  }
  return out.save();
}

export async function createPosterPdf(file: File, gridCols: number, gridRows: number): Promise<Uint8Array> {
  const bytes = await fileToBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(bytes, src.getPageIndices());
  const tileW = PAGE_SIZES_PT.A4[0];
  const tileH = PAGE_SIZES_PT.A4[1];

  for (const ep of embedded) {
    const totalW = tileW * gridCols;
    const totalH = tileH * gridRows;
    const scale = Math.min(totalW / ep.width, totalH / ep.height);
    const drawnW = ep.width * scale;
    const drawnH = ep.height * scale;
    const offsetX = (totalW - drawnW) / 2;
    const offsetY = (totalH - drawnH) / 2;

    for (let r = 0; r < gridRows; r++) {
      for (let c = 0; c < gridCols; c++) {
        const page = out.addPage([tileW, tileH]);
        const x = offsetX - c * tileW;
        const y = offsetY - (gridRows - 1 - r) * tileH;
        page.drawPage(ep, { x, y, width: drawnW, height: drawnH });
        page.drawRectangle({ x: 0, y: 0, width: tileW, height: tileH, borderColor: rgb(0.75, 0.78, 0.82), borderWidth: 0.5 });
      }
    }
  }
  return out.save();
}

export async function overlayPdf(baseFile: File, overlayFile: File, mode: 'foreground' | 'background', opacity = 1): Promise<Uint8Array> {
  const baseBytes = await fileToBytes(baseFile);
  const overBytes = await fileToBytes(overlayFile);
  const baseDoc = await PDFDocument.load(baseBytes, { ignoreEncryption: true });
  const overDoc = await PDFDocument.load(overBytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const baseEmbedded = await out.embedPdf(baseBytes, baseDoc.getPageIndices());
  const overEmbedded = await out.embedPdf(overBytes, overDoc.getPageIndices());

  for (let i = 0; i < baseEmbedded.length; i++) {
    const bp = baseEmbedded[i];
    const op = overEmbedded[Math.min(i, overEmbedded.length - 1)];
    const page = out.addPage([bp.width, bp.height]);
    if (mode === 'background') {
      page.drawPage(op, { x: 0, y: 0, width: bp.width, height: bp.height, opacity });
      page.drawPage(bp, { x: 0, y: 0, width: bp.width, height: bp.height });
    } else {
      page.drawPage(bp, { x: 0, y: 0, width: bp.width, height: bp.height });
      page.drawPage(op, { x: 0, y: 0, width: bp.width, height: bp.height, opacity });
    }
  }
  return out.save();
}

export async function addWatermarkToPdf(
  file: File,
  opts: {
    text: string;
    opacity: number;
    fontSize: number;
    rotation: number;
    colorHex: string;
    position: 'center' | 'diagonal' | 'top' | 'bottom' | 'tile';
    imageFile?: File | null;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const c = hexToRgbNorm(opts.colorHex);

  let embeddedImg: Awaited<ReturnType<PDFDocument['embedPng']>> | null = null;
  if (opts.imageFile) {
    const ib = await fileToBytes(opts.imageFile);
    if (opts.imageFile.type.includes('png')) embeddedImg = await doc.embedPng(ib);
    else embeddedImg = await doc.embedJpg(ib);
  }

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    if (embeddedImg) {
      const w = Math.min(width * 0.45, embeddedImg.width);
      const h = (w / embeddedImg.width) * embeddedImg.height;
      const x = (width - w) / 2;
      const y = opts.position === 'top' ? height - h - 40 : opts.position === 'bottom' ? 40 : (height - h) / 2;
      page.drawImage(embeddedImg, { x, y, width: w, height: h, opacity: opts.opacity });
    } else if (opts.text.trim()) {
      const textWidth = font.widthOfTextAtSize(opts.text, opts.fontSize);
      if (opts.position === 'tile') {
        for (let y = 80; y < height; y += 160) {
          for (let x = 40; x < width; x += Math.max(180, textWidth + 70)) {
            page.drawText(opts.text, {
              x,
              y,
              size: Math.max(14, opts.fontSize * 0.65),
              font,
              color: rgb(c.r, c.g, c.b),
              opacity: opts.opacity,
              rotate: degrees(opts.rotation),
            });
          }
        }
      } else {
        let y = height / 2;
        if (opts.position === 'top') y = height - 64;
        if (opts.position === 'bottom') y = 52;
        const x = opts.position === 'diagonal' ? (width - textWidth * 0.7) / 2 : (width - textWidth) / 2;
        page.drawText(opts.text, {
          x: Math.max(20, x),
          y,
          size: opts.fontSize,
          font,
          color: rgb(c.r, c.g, c.b),
          opacity: opts.opacity,
          rotate: degrees(opts.position === 'diagonal' ? opts.rotation : 0),
        });
      }
    }
  }
  return doc.save();
}

export async function addPageNumbersToPdf(
  file: File,
  opts: {
    format: 'number' | 'page-of' | 'slash';
    position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right';
    fontSize: number;
    colorHex: string;
    startNumber: number;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const c = hexToRgbNorm(opts.colorHex);
  const pages = doc.getPages();
  const total = pages.length;

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const num = opts.startNumber + i;
    const label =
      opts.format === 'page-of'
        ? `Page ${num} of ${opts.startNumber + total - 1}`
        : opts.format === 'slash'
          ? `${num} / ${opts.startNumber + total - 1}`
          : `${num}`;
    const tw = font.widthOfTextAtSize(label, opts.fontSize);
    let x = (width - tw) / 2;
    let y = 24;
    if (opts.position.includes('right')) x = width - tw - 32;
    if (opts.position.includes('left')) x = 32;
    if (opts.position.includes('top')) y = height - 28;
    page.drawText(label, { x, y, size: opts.fontSize, font, color: rgb(c.r, c.g, c.b) });
  });
  return doc.save();
}

export async function addHeaderFooterToPdf(
  file: File,
  opts: {
    headerLeft: string;
    headerRight: string;
    footerLeft: string;
    footerRight: string;
    fontSize: number;
    colorHex: string;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const c = hexToRgbNorm(opts.colorHex);
  const pages = doc.getPages();
  const today = new Date().toISOString().slice(0, 10);

  const expand = (tpl: string, pageNum: number) =>
    tpl
      .replace(/\{page\}/gi, String(pageNum))
      .replace(/\{pages\}/gi, String(pages.length))
      .replace(/\{date\}/gi, today)
      .replace(/\{file\}/gi, file.name);

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const hl = expand(opts.headerLeft, i + 1);
    const hr = expand(opts.headerRight, i + 1);
    const fl = expand(opts.footerLeft, i + 1);
    const fr = expand(opts.footerRight, i + 1);
    if (hl) page.drawText(hl, { x: 32, y: height - 26, size: opts.fontSize, font, color: rgb(c.r, c.g, c.b) });
    if (hr) page.drawText(hr, { x: Math.max(32, width - font.widthOfTextAtSize(hr, opts.fontSize) - 32), y: height - 26, size: opts.fontSize, font, color: rgb(c.r, c.g, c.b) });
    if (fl) page.drawText(fl, { x: 32, y: 20, size: opts.fontSize, font, color: rgb(c.r, c.g, c.b) });
    if (fr) page.drawText(fr, { x: Math.max(32, width - font.widthOfTextAtSize(fr, opts.fontSize) - 32), y: 20, size: opts.fontSize, font, color: rgb(c.r, c.g, c.b) });
  });
  return doc.save();
}

export async function resizePdfPages(
  file: File,
  targetSize: string,
  customWmm = 210,
  customHmm = 297
): Promise<Uint8Array> {
  const bytes = await fileToBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const embedded = await out.embedPdf(bytes, src.getPageIndices());
  const mmToPt = 72 / 25.4;
  const [tw, th] =
    targetSize === 'Custom'
      ? [Math.max(72, customWmm * mmToPt), Math.max(72, customHmm * mmToPt)]
      : PAGE_SIZES_PT[targetSize] || PAGE_SIZES_PT.A4;

  for (const ep of embedded) {
    const page = out.addPage([tw, th]);
    const scale = Math.min(tw / ep.width, th / ep.height);
    const w = ep.width * scale;
    const h = ep.height * scale;
    page.drawPage(ep, { x: (tw - w) / 2, y: (th - h) / 2, width: w, height: h });
  }
  return out.save();
}

export async function cropPdfPages(
  file: File,
  marginsPct: { top: number; bottom: number; left: number; right: number }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const left = (marginsPct.left / 100) * width;
    const right = (marginsPct.right / 100) * width;
    const top = (marginsPct.top / 100) * height;
    const bottom = (marginsPct.bottom / 100) * height;
    const newW = Math.max(36, width - left - right);
    const newH = Math.max(36, height - top - bottom);
    page.setCropBox(left, bottom, newW, newH);
    page.setMediaBox(left, bottom, newW, newH);
  }
  return doc.save();
}

export async function updatePdfMetadata(
  file: File,
  meta: { title: string; author: string; subject: string; keywords: string; creator?: string }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  doc.setTitle(meta.title);
  doc.setAuthor(meta.author);
  doc.setSubject(meta.subject);
  doc.setKeywords(meta.keywords.split(',').map((k) => k.trim()).filter(Boolean));
  if (meta.creator !== undefined) doc.setCreator(meta.creator);
  doc.setModificationDate(new Date());
  return doc.save();
}

export async function removePdfMetadata(file: File): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setCreator('');
  doc.setProducer('');
  doc.setCreationDate(new Date(0));
  doc.setModificationDate(new Date(0));
  return doc.save();
}

export async function flattenPdfFile(file: File): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  try {
    doc.getForm().flatten();
  } catch {
    // document may not have form fields
  }
  return doc.save();
}

export async function addBookmarkTocPage(
  file: File,
  bookmarks: Array<{ title: string; page: number }>
): Promise<Uint8Array> {
  const src = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const fontBold = await out.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await out.embedFont(StandardFonts.Helvetica);

  const tocPage = out.addPage(PAGE_SIZES_PT.A4);
  const { width, height } = tocPage.getSize();
  tocPage.drawText('Table of Contents', { x: 48, y: height - 64, size: 20, font: fontBold, color: rgb(0.1, 0.12, 0.16) });
  tocPage.drawLine({ start: { x: 48, y: height - 76 }, end: { x: width - 48, y: height - 76 }, thickness: 1, color: rgb(0.86, 0.15, 0.15) });

  let y = height - 110;
  for (const bm of bookmarks) {
    if (y < 60) break;
    tocPage.drawText(bm.title, { x: 48, y, size: 11, font: fontReg, color: rgb(0.18, 0.21, 0.26) });
    const pStr = `Page ${bm.page}`;
    tocPage.drawText(pStr, { x: width - 48 - fontReg.widthOfTextAtSize(pStr, 11), y, size: 11, font: fontBold, color: rgb(0.35, 0.39, 0.45) });
    y -= 24;
  }

  const copied = await out.copyPages(src, src.getPageIndices());
  copied.forEach((p) => out.addPage(p));
  return out.save();
}

export async function setPdfViewerPreferences(
  file: File,
  prefs: {
    pageLayout: 'SinglePage' | 'OneColumn' | 'TwoColumnLeft' | 'TwoPageLeft';
    hideToolbar: boolean;
    hideMenubar: boolean;
    fitWindow: boolean;
    centerWindow: boolean;
    displayDocTitle: boolean;
  }
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(await fileToBytes(file), { ignoreEncryption: true });
  doc.catalog.set(PDFName.of('PageLayout'), PDFName.of(prefs.pageLayout));
  const vp = doc.context.obj({
    HideToolbar: prefs.hideToolbar,
    HideMenubar: prefs.hideMenubar,
    FitWindow: prefs.fitWindow,
    CenterWindow: prefs.centerWindow,
    DisplayDocTitle: prefs.displayDocTitle,
  }) as PDFDict;
  doc.catalog.set(PDFName.of('ViewerPreferences'), vp);
  vp.set(PDFName.of('PrintScaling'), PDFName.of('AppDefault'));
  // Ensure clean version header mark
  void PDFNumber;
  return doc.save();
}

export async function repairAndOptimizePdf(file: File, pdfA = false): Promise<Uint8Array> {
  const bytes = await fileToBytes(file);
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true, throwOnInvalidObject: false });
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, src.getPageIndices());
  pages.forEach((p) => out.addPage(p));
  out.setTitle(src.getTitle() || sanitizeBaseName(file.name));
  out.setAuthor(src.getAuthor() || 'DocuBox PDF');
  out.setProducer(pdfA ? 'DocuBox PDF/A-2b Archival Exporter' : 'DocuBox PDF Repair');
  out.setModificationDate(new Date());
  return out.save({ useObjectStreams: !pdfA });
}

/** Rasterize PDF with optional compression, grayscale, invert, brightness/contrast/saturation, or CMYK simulation */
export async function transformPdfVisual(
  file: File,
  opts: {
    scale?: number;
    quality?: number;
    grayscale?: boolean;
    invert?: boolean;
    brightness?: number; // 0.5 - 1.5
    contrast?: number; // 0.5 - 1.5
    saturation?: number; // 0 - 2
    cmykSim?: boolean;
    redactBoxes?: Record<number, Array<{ xPct: number; yPct: number; wPct: number; hPct: number }>>;
    onProgress?: (pct: number) => void;
  }
): Promise<Uint8Array> {
  const bytes = await fileToBytes(file);
  const pdfJs = await loadPdfJsDocument(bytes);
  const out = await PDFDocument.create();
  const scale = opts.scale ?? 1.4;
  const quality = opts.quality ?? 0.78;

  for (let p = 1; p <= pdfJs.numPages; p++) {
    const page = await pdfJs.getPage(p);
    const origVp = page.getViewport({ scale: 1 });
    const canvas = await renderPageToCanvas(pdfJs, p, scale);
    const ctx = canvas.getContext('2d')!;

    if (opts.grayscale || opts.invert || opts.cmykSim || (opts.brightness && opts.brightness !== 1) || (opts.contrast && opts.contrast !== 1) || (opts.saturation && opts.saturation !== 1)) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      const br = opts.brightness ?? 1;
      const ct = opts.contrast ?? 1;
      const sat = opts.grayscale ? 0 : (opts.saturation ?? 1);

      for (let i = 0; i < d.length; i += 4) {
        let r = d[i];
        let g = d[i + 1];
        let b = d[i + 2];

        // Brightness & contrast
        r = (r - 128) * ct + 128 * br;
        g = (g - 128) * ct + 128 * br;
        b = (b - 128) * ct + 128 * br;

        // Saturation / grayscale
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = gray + (r - gray) * sat;
        g = gray + (g - gray) * sat;
        b = gray + (b - gray) * sat;

        // CMYK gamut simulation (soft clip bright RGB neon tones to print gamut)
        if (opts.cmykSim) {
          r = r * 0.91 + 10;
          g = g * 0.89 + 12;
          b = b * 0.85 + 16;
        }

        if (opts.invert) {
          r = 255 - r;
          g = 255 - g;
          b = 255 - b;
        }

        d[i] = Math.max(0, Math.min(255, r));
        d[i + 1] = Math.max(0, Math.min(255, g));
        d[i + 2] = Math.max(0, Math.min(255, b));
      }
      ctx.putImageData(imgData, 0, 0);
    }

    // Apply permanent blackouts if redacting
    const boxes = opts.redactBoxes?.[p - 1];
    if (boxes && boxes.length) {
      ctx.fillStyle = '#000000';
      for (const bx of boxes) {
        ctx.fillRect(bx.xPct * canvas.width, bx.yPct * canvas.height, bx.wPct * canvas.width, bx.hPct * canvas.height);
      }
    }

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const bin = atob(dataUrl.split(',')[1]);
    const jpgBytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) jpgBytes[i] = bin.charCodeAt(i);
    const jpgImg = await out.embedJpg(jpgBytes);
    const outPage = out.addPage([origVp.width, origVp.height]);
    outPage.drawImage(jpgImg, { x: 0, y: 0, width: origVp.width, height: origVp.height });
    opts.onProgress?.(Math.round((p / pdfJs.numPages) * 100));
  }

  await destroyPdfDoc(pdfJs);
  return out.save();
}

export async function inspectPdfInfo(file: File): Promise<PdfMetadataInfo> {
  const bytes = await fileToBytes(file);
  const header = new TextDecoder('latin1').decode(bytes.slice(0, 16));
  const versionMatch = header.match(/%PDF-(\d+\.\d+)/);
  const rawLatin = new TextDecoder('latin1').decode(bytes);
  const hasSignatures = rawLatin.includes('/ByteRange') && rawLatin.includes('/Sig');
  const hasEmbeddedImages = rawLatin.includes('/Subtype/Image') || rawLatin.includes('/Subtype /Image');

  // Detect font base names loosely from raw stream dictionaries
  const fontMatches = Array.from(rawLatin.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+\-_]+)/g)).map((m) =>
    m[1].replace(/^[A-Z]{6}\+/, '')
  );
  const uniqueFonts = Array.from(new Set(fontMatches)).slice(0, 20);

  let doc: PDFDocument | null = null;
  let encrypted = false;
  try {
    doc = await PDFDocument.load(bytes);
  } catch {
    encrypted = true;
    try {
      doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
    } catch {
      doc = null;
    }
  }

  if (!doc) {
    return {
      fileName: file.name,
      fileSize: file.size,
      pageCount: 0,
      pdfVersion: versionMatch?.[1] || 'Unknown',
      title: '',
      author: '',
      subject: '',
      keywords: '',
      creator: '',
      producer: '',
      creationDate: '',
      modDate: '',
      encrypted: true,
      hasForms: false,
      hasSignatures,
      hasEmbeddedImages,
      fonts: uniqueFonts,
      pageDimensions: [],
    };
  }

  const mmFactor = 25.4 / 72;
  const pageDimensions = doc.getPages().map((pg, idx) => {
    const { width, height } = pg.getSize();
    return {
      page: idx + 1,
      widthPt: Math.round(width),
      heightPt: Math.round(height),
      widthMm: Math.round(width * mmFactor),
      heightMm: Math.round(height * mmFactor),
      orientation: width > height ? 'Landscape' : 'Portrait',
    };
  });

  let hasForms = false;
  try {
    hasForms = doc.getForm().getFields().length > 0;
  } catch {
    hasForms = false;
  }

  return {
    fileName: file.name,
    fileSize: file.size,
    pageCount: doc.getPageCount(),
    pdfVersion: versionMatch?.[1] || '1.7',
    title: doc.getTitle() || '',
    author: doc.getAuthor() || '',
    subject: doc.getSubject() || '',
    keywords: doc.getKeywords() || '',
    creator: doc.getCreator() || '',
    producer: doc.getProducer() || '',
    creationDate: doc.getCreationDate()?.toISOString().slice(0, 10) || '',
    modDate: doc.getModificationDate()?.toISOString().slice(0, 10) || '',
    encrypted,
    hasForms,
    hasSignatures,
    hasEmbeddedImages,
    fonts: uniqueFonts,
    pageDimensions,
  };
}

export async function extractPdfTextByPage(file: File): Promise<Array<{ page: number; text: string; rows: string[][] }>> {
  const bytes = await fileToBytes(file);
  const pdfJs = await loadPdfJsDocument(bytes);
  const results: Array<{ page: number; text: string; rows: string[][] }> = [];

  for (let p = 1; p <= pdfJs.numPages; p++) {
    const page = await pdfJs.getPage(p);
    const content = await page.getTextContent();
    const linesMap = new Map<number, Array<{ x: number; str: string }>>();

    for (const item of content.items) {
      if ('str' in item && item.str.trim()) {
        const yBucket = Math.round(item.transform[5] / 5) * 5;
        const x = item.transform[4];
        const existing = linesMap.get(yBucket) || [];
        existing.push({ x, str: item.str });
        linesMap.set(yBucket, existing);
      }
    }

    const sortedY = Array.from(linesMap.keys()).sort((a, b) => b - a);
    const rows: string[][] = [];
    const lines: string[] = [];
    for (const y of sortedY) {
      const cells = linesMap.get(y)!.sort((a, b) => a.x - b.x);
      lines.push(cells.map((c) => c.str).join(' '));
      rows.push(cells.map((c) => c.str.trim()).filter(Boolean));
    }
    results.push({ page: p, text: lines.join('\n'), rows });
  }
  await destroyPdfDoc(pdfJs);
  return results;
}

export async function extractPdfPagesAsImagesZip(
  file: File,
  format: 'png' | 'jpg' | 'svg' = 'png',
  scale = 1.6
): Promise<{ blob: Blob; images: Array<{ name: string; dataUrl: string; page: number }> }> {
  const bytes = await fileToBytes(file);
  const pdfJs = await loadPdfJsDocument(bytes);
  const base = sanitizeBaseName(file.name);
  const zip = new JSZip();
  const images: Array<{ name: string; dataUrl: string; page: number }> = [];

  for (let p = 1; p <= pdfJs.numPages; p++) {
    const canvas = await renderPageToCanvas(pdfJs, p, scale);
    const ext = format === 'jpg' ? 'jpg' : format === 'svg' ? 'svg' : 'png';
    const name = `${base}_page_${p}.${ext}`;

    if (format === 'svg') {
      const pngUrl = canvas.toDataURL('image/png');
      const svg = `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}">\n  <image href="${pngUrl}" width="${canvas.width}" height="${canvas.height}" />\n</svg>`;
      zip.file(name, svg);
      images.push({ name, dataUrl: pngUrl, page: p });
    } else {
      const mime = format === 'jpg' ? 'image/jpeg' : 'image/png';
      const dataUrl = canvas.toDataURL(mime, 0.9);
      const bin = atob(dataUrl.split(',')[1]);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      zip.file(name, arr);
      images.push({ name, dataUrl, page: p });
    }
  }

  await destroyPdfDoc(pdfJs);
  const blob = await zip.generateAsync({ type: 'blob' });
  return { blob, images };
}

/** Generate a clean styled PDF from plain text lines with automatic pagination */
export async function createTextDocumentPdf(opts: {
  title: string;
  subtitle?: string;
  body: string;
  pageSize?: 'A4' | 'Letter' | 'Legal' | 'A3';
  author?: string;
  footerText?: string;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await doc.embedFont(StandardFonts.Helvetica);
  const [pageW, pageH] = PAGE_SIZES_PT[opts.pageSize || 'A4'];
  const marginX = 50;
  const maxWidth = pageW - marginX * 2;
  const fontSize = 10.5;
  const lineHeight = 16;

  doc.setTitle(opts.title);
  if (opts.author) doc.setAuthor(opts.author);
  doc.setCreator('DocuBox PDF');

  let page = doc.addPage([pageW, pageH]);
  let y = pageH - 56;

  if (opts.title) {
    page.drawText(opts.title.slice(0, 90), { x: marginX, y, size: 19, font: fontBold, color: rgb(0.08, 0.1, 0.14) });
    y -= 24;
  }
  if (opts.subtitle) {
    page.drawText(opts.subtitle.slice(0, 120), { x: marginX, y, size: 10.5, font: fontReg, color: rgb(0.4, 0.44, 0.5) });
    y -= 18;
  }
  page.drawLine({ start: { x: marginX, y }, end: { x: pageW - marginX, y }, thickness: 1, color: rgb(0.86, 0.15, 0.15) });
  y -= 24;

  const sanitize = (s: string) => s.replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ');
  const paragraphs = opts.body.split('\n');

  for (const rawPara of paragraphs) {
    const para = sanitize(rawPara);
    if (!para.trim()) {
      y -= lineHeight * 0.7;
      continue;
    }
    const isHeading = para.startsWith('# ');
    const isSubheading = para.startsWith('## ');
    const cleanText = isHeading ? para.slice(2) : isSubheading ? para.slice(3) : para;
    const f = isHeading || isSubheading ? fontBold : fontReg;
    const sz = isHeading ? 14 : isSubheading ? 12 : fontSize;

    const words = cleanText.split(/\s+/);
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (f.widthOfTextAtSize(test, sz) > maxWidth && line) {
        if (y < 54) {
          page = doc.addPage([pageW, pageH]);
          y = pageH - 54;
        }
        page.drawText(line, { x: marginX, y, size: sz, font: f, color: rgb(0.16, 0.19, 0.24) });
        y -= lineHeight + (isHeading ? 4 : 0);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) {
      if (y < 54) {
        page = doc.addPage([pageW, pageH]);
        y = pageH - 54;
      }
      page.drawText(line, { x: marginX, y, size: sz, font: f, color: rgb(0.16, 0.19, 0.24) });
      y -= lineHeight + (isHeading ? 6 : 2);
    }
  }

  const allPages = doc.getPages();
  allPages.forEach((pg, idx) => {
    const footer = opts.footerText || `Page ${idx + 1} of ${allPages.length}`;
    pg.drawText(footer, { x: marginX, y: 26, size: 8.5, font: fontReg, color: rgb(0.5, 0.54, 0.6) });
  });

  return doc.save();
}
