import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  PageOrientation,
  SectionType,
  AlignmentType,
  type ISectionOptions,
  type FileChild,
} from 'docx';
import { destroyPdfDoc, loadPdfJsDocument } from './pdfWorker';
import { fileToBytes, renderPageToCanvas } from './pdfEngine';

export type DocxConversionMode = 'exact-visual' | 'editable-layout' | 'editable-flow';

interface TextChunk {
  x: number;
  y: number; // PDF y from bottom
  topY: number; // normalized y from top
  w: number;
  h: number;
  fontSize: number;
  str: string;
  fontName: string;
  bold: boolean;
  italic: boolean;
}

interface TextLine {
  topY: number;
  bottomY: number;
  fontSize: number;
  chunks: TextChunk[];
  segments: Array<{ x: number; w: number; text: string; fontSize: number; bold: boolean; italic: boolean }>;
}

const ptToTwips = (pt: number) => Math.max(0, Math.round(pt * 20));
const ptToHalfPt = (pt: number) => Math.max(10, Math.round(pt * 2));
const ptToPx96 = (pt: number) => Math.max(1, Math.round((pt * 96) / 72));

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function groupPageItemsIntoLines(
  items: Array<unknown>,
  styles: Record<string, { fontFamily?: string; ascent?: number; descent?: number }>,
  pageHeight: number
): TextLine[] {
  const chunks: TextChunk[] = [];

  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || !('str' in raw)) continue;
    const item = raw as {
      str: string;
      transform: number[];
      width: number;
      height: number;
      fontName?: string;
    };
    const str = item.str;
    if (!str || !str.replace(/\s/g, '').length) continue;

    const scaleX = Math.hypot(item.transform[0], item.transform[1]);
    const scaleY = Math.hypot(item.transform[2], item.transform[3]);
    const fontSize = Math.max(6, Math.min(72, Math.abs(item.height || scaleY || scaleX || 10)));
    const x = item.transform[4];
    const y = item.transform[5];
    const topY = pageHeight - y - fontSize * 0.85;
    const rawFont = item.fontName || '';
    const styleInfo = styles?.[rawFont];
    const fontHint = `${rawFont} ${styleInfo?.fontFamily || ''}`.toLowerCase();
    const bold = /bold|black|heavy|semibold|demi|-bd\b|\bb\b/.test(fontHint);
    const italic = /italic|oblique|-it\b/.test(fontHint);

    chunks.push({
      x,
      y,
      topY,
      w: Math.max(2, item.width || str.length * fontSize * 0.5),
      h: fontSize,
      fontSize,
      str,
      fontName: styleInfo?.fontFamily || 'Calibri',
      bold,
      italic,
    });
  }

  if (!chunks.length) return [];

  // Sort top-to-bottom, then left-to-right
  chunks.sort((a, b) => a.topY - b.topY || a.x - b.x);

  const grouped: TextChunk[][] = [];
  for (const ch of chunks) {
    const last = grouped[grouped.length - 1];
    if (last) {
      const refY = last[0].topY;
      const tol = Math.max(3, Math.min(last[0].fontSize, ch.fontSize) * 0.55);
      if (Math.abs(ch.topY - refY) <= tol) {
        last.push(ch);
        continue;
      }
    }
    grouped.push([ch]);
  }

  return grouped.map((row) => {
    row.sort((a, b) => a.x - b.x);
    const topY = Math.min(...row.map((c) => c.topY));
    const maxFont = Math.max(...row.map((c) => c.fontSize));
    const bottomY = topY + maxFont * 1.15;

    // Merge close runs into readable segments; keep wide gaps separate for column/table detection
    const segments: TextLine['segments'] = [];
    for (const c of row) {
      const prev = segments[segments.length - 1];
      if (prev) {
        const gap = c.x - (prev.x + prev.w);
        const spaceThresh = Math.max(12, Math.max(prev.fontSize, c.fontSize) * 1.5);
        if (gap < spaceThresh) {
          const needsSpace = gap > Math.max(1.2, Math.min(prev.fontSize, c.fontSize) * 0.22);
          prev.text += (needsSpace && !prev.text.endsWith(' ') && !c.str.startsWith(' ') ? ' ' : '') + c.str;
          prev.w = Math.max(prev.w, c.x + c.w - prev.x);
          prev.bold = prev.bold || c.bold;
          prev.fontSize = Math.max(prev.fontSize, c.fontSize);
          continue;
        }
      }
      segments.push({
        x: c.x,
        w: c.w,
        text: c.str,
        fontSize: c.fontSize,
        bold: c.bold,
        italic: c.italic,
      });
    }

    return { topY, bottomY, fontSize: maxFont, chunks: row, segments };
  });
}

function buildEditablePageChildren(
  lines: TextLine[],
  pageWidthPt: number,
  marginLeftPt: number,
  marginRightPt: number,
  bodyFontSize: number
): FileChild[] {
  const children: FileChild[] = [];
  const usableWidthPt = Math.max(120, pageWidthPt - marginLeftPt - marginRightPt);
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const prevBottom = i > 0 ? lines[i - 1].bottomY : line.topY;
    const gapBeforePt = i > 0 ? Math.max(0, Math.min(48, line.topY - prevBottom)) : 0;

    // Detect consecutive multi-column lines (table / aligned grid block)
    if (line.segments.length >= 2) {
      const tableLines: TextLine[] = [line];
      let j = i + 1;
      while (j < lines.length && lines[j].segments.length >= 2 && lines[j].topY - lines[j - 1].bottomY < 18) {
        tableLines.push(lines[j]);
        j++;
      }

      if (tableLines.length >= 2 || line.segments.length >= 3) {
        const colCount = Math.max(...tableLines.map((tl) => tl.segments.length));
        const colWidthTwips = Math.floor(ptToTwips(usableWidthPt) / colCount);

        const rows = tableLines.map((tl, rIdx) => {
          const cells = Array.from({ length: colCount }, (_, cIdx) => {
            const seg = tl.segments[cIdx];
            return new TableCell({
              width: { size: colWidthTwips, type: WidthType.DXA },
              borders: NO_BORDERS,
              margins: { top: 20, bottom: 20, left: 40, right: 40 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0, line: Math.round(tl.fontSize * 22) },
                  children: seg
                    ? [
                        new TextRun({
                          text: seg.text,
                          size: ptToHalfPt(seg.fontSize),
                          bold: seg.bold || (rIdx === 0 && tableLines.length >= 3),
                          italics: seg.italic,
                          font: 'Calibri',
                        }),
                      ]
                    : [],
                }),
              ],
            });
          });
          return new TableRow({ children: cells });
        });

        children.push(
          new Table({
            width: { size: ptToTwips(usableWidthPt), type: WidthType.DXA },
            borders: NO_BORDERS,
            rows,
          })
        );
        i = j;
        continue;
      }

      // Single 2-column line (e.g., Date on right, Title on left)
      const leftSeg = line.segments[0];
      const rightSeg = line.segments[line.segments.length - 1];
      const leftRatio = Math.max(0.3, Math.min(0.75, (rightSeg.x - marginLeftPt) / usableWidthPt));
      const leftTw = Math.round(ptToTwips(usableWidthPt) * leftRatio);
      const rightTw = Math.max(100, ptToTwips(usableWidthPt) - leftTw);

      children.push(
        new Table({
          width: { size: ptToTwips(usableWidthPt), type: WidthType.DXA },
          borders: NO_BORDERS,
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  width: { size: leftTw, type: WidthType.DXA },
                  borders: NO_BORDERS,
                  children: [
                    new Paragraph({
                      spacing: { before: ptToTwips(gapBeforePt), after: 20 },
                      children: [
                        new TextRun({
                          text: leftSeg.text,
                          size: ptToHalfPt(leftSeg.fontSize),
                          bold: leftSeg.bold || leftSeg.fontSize > bodyFontSize * 1.18,
                          italics: leftSeg.italic,
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ],
                }),
                new TableCell({
                  width: { size: rightTw, type: WidthType.DXA },
                  borders: NO_BORDERS,
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.RIGHT,
                      spacing: { before: ptToTwips(gapBeforePt), after: 20 },
                      children: [
                        new TextRun({
                          text: rightSeg.text,
                          size: ptToHalfPt(rightSeg.fontSize),
                          bold: rightSeg.bold,
                          italics: rightSeg.italic,
                          font: 'Calibri',
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
      i++;
      continue;
    }

    // Standard single-column line
    const seg = line.segments[0];
    const isHeading = seg.fontSize > bodyFontSize * 1.22;
    const indentPt = Math.max(0, Math.min(usableWidthPt * 0.45, seg.x - marginLeftPt));

    children.push(
      new Paragraph({
        indent: indentPt > 10 ? { left: ptToTwips(indentPt) } : undefined,
        spacing: {
          before: ptToTwips(gapBeforePt),
          after: 0,
          line: Math.round(Math.max(10, seg.fontSize) * 23),
        },
        children: [
          new TextRun({
            text: seg.text,
            size: ptToHalfPt(seg.fontSize),
            bold: seg.bold || isHeading,
            italics: seg.italic,
            font: 'Calibri',
          }),
        ],
      })
    );
    i++;
  }

  return children;
}

export async function convertPdfToDocx(
  file: File,
  mode: DocxConversionMode = 'exact-visual',
  scale = 2.0,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; pageCount: number; previewText: string; images: Array<{ name: string; dataUrl: string; page: number }> }> {
  const bytes = await fileToBytes(file);
  const pdfJs = await loadPdfJsDocument(bytes);
  const sections: ISectionOptions[] = [];
  const textPreviews: string[] = [];
  const images: Array<{ name: string; dataUrl: string; page: number }> = [];

  try {
    for (let p = 1; p <= pdfJs.numPages; p++) {
      const page = await pdfJs.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const widthPt = vp.width;
      const heightPt = vp.height;
      const isLandscape = widthPt > heightPt;

      // Always capture a thumbnail preview for the first 6 pages so users verify visual match
      if (p <= 6 && mode !== 'exact-visual') {
        const thumb = await renderPageToCanvas(pdfJs, p, 0.7);
        images.push({ name: `page_${p}.png`, dataUrl: thumb.toDataURL('image/png'), page: p });
      }

      if (mode === 'exact-visual') {
        // Render page at crisp DPI and lock EXACT PDF page size + zero margins + zero overflow
        const renderScale = Math.max(1.4, Math.min(2.6, scale));
        const canvas = await renderPageToCanvas(pdfJs, p, renderScale);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        const bin = atob(dataUrl.split(',')[1]);
        const imgBytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);

        if (p <= 8) images.push({ name: `page_${p}.jpg`, dataUrl, page: p });

        // Shave 2px off height to strictly avoid accidental blank trailing overflow page in Word
        const imgWpx = ptToPx96(widthPt);
        const imgHpx = Math.max(10, ptToPx96(heightPt) - 2);

        sections.push({
          properties: {
            type: p === 1 ? SectionType.CONTINUOUS : SectionType.NEXT_PAGE,
            page: {
              size: {
                width: ptToTwips(widthPt),
                height: ptToTwips(heightPt),
                orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
              },
              margin: { top: 0, right: 0, bottom: 0, left: 0, header: 0, footer: 0, gutter: 0 },
            },
          },
          children: [
            new Paragraph({
              spacing: { before: 0, after: 0, line: 240 },
              children: [
                new ImageRun({
                  type: 'jpg',
                  data: imgBytes,
                  transformation: { width: imgWpx, height: imgHpx },
                }),
              ],
            }),
          ],
        });
      } else {
        const content = await page.getTextContent();
        const lines = groupPageItemsIntoLines(
          content.items,
          (content as unknown as { styles?: Record<string, { fontFamily?: string }> }).styles || {},
          heightPt
        );

        const pageText = lines.map((l) => l.segments.map((s) => s.text).join('  ')).join('\n');
        textPreviews.push(`--- Page ${p} ---\n${pageText}`);

        // Compute body font size (median across chunks)
        const allSizes = lines.flatMap((l) => l.segments.map((s) => s.fontSize)).sort((a, b) => a - b);
        const bodyFontSize = allSizes.length ? allSizes[Math.floor(allSizes.length / 2)] : 10.5;

        // Detect actual page margins from text bounding box (clamped safely)
        const minX = lines.length ? Math.min(...lines.flatMap((l) => l.segments.map((s) => s.x))) : 42;
        const maxRight = lines.length ? Math.max(...lines.flatMap((l) => l.segments.map((s) => s.x + s.w))) : widthPt - 42;
        const minTop = lines.length ? Math.min(...lines.map((l) => l.topY)) : 36;
        const marginLeft = Math.max(18, Math.min(90, minX));
        const marginRight = Math.max(18, Math.min(90, widthPt - maxRight));
        const marginTop = Math.max(18, Math.min(72, minTop));
        const marginBottom = 24;

        let children: FileChild[];
        if (mode === 'editable-layout' && lines.length > 0) {
          children = buildEditablePageChildren(lines, widthPt, marginLeft, marginRight, bodyFontSize);
        } else if (lines.length > 0) {
          children = lines.map((l) => {
            const text = l.segments.map((s) => s.text).join(' ');
            const isHeading = l.fontSize > bodyFontSize * 1.22;
            return new Paragraph({
              spacing: { before: isHeading ? 160 : 60, after: 60 },
              children: [
                new TextRun({
                  text,
                  size: ptToHalfPt(l.fontSize),
                  bold: isHeading || l.segments[0]?.bold,
                  font: 'Calibri',
                }),
              ],
            });
          });
        } else {
          // Scanned / image-only PDF page fallback: embed rendered page image so NO page is lost
          const canvas = await renderPageToCanvas(pdfJs, p, 1.8);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          const bin = atob(dataUrl.split(',')[1]);
          const imgBytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) imgBytes[i] = bin.charCodeAt(i);
          children = [
            new Paragraph({
              spacing: { before: 0, after: 0 },
              children: [
                new ImageRun({
                  type: 'jpg',
                  data: imgBytes,
                  transformation: {
                    width: Math.max(100, ptToPx96(widthPt - marginLeft - marginRight)),
                    height: Math.max(100, ptToPx96(heightPt - marginTop - marginBottom) - 16),
                  },
                }),
              ],
            }),
          ];
        }

        sections.push({
          properties: {
            type: p === 1 ? SectionType.CONTINUOUS : SectionType.NEXT_PAGE,
            page: {
              size: {
                width: ptToTwips(widthPt),
                height: ptToTwips(heightPt),
                orientation: isLandscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
              },
              margin: {
                top: ptToTwips(marginTop),
                bottom: ptToTwips(marginBottom),
                left: ptToTwips(marginLeft),
                right: ptToTwips(marginRight),
                header: 0,
                footer: 0,
              },
            },
          },
          children,
        });
      }

      onProgress?.(Math.round((p / pdfJs.numPages) * 100));
    }

    const doc = new Document({
      creator: 'DocuBox PDF',
      title: file.name.replace(/\.pdf$/i, ''),
      sections,
    });

    const blob = await Packer.toBlob(doc);
    return {
      blob,
      pageCount: pdfJs.numPages,
      previewText: textPreviews.join('\n\n'),
      images,
    };
  } finally {
    await destroyPdfDoc(pdfJs);
  }
}
