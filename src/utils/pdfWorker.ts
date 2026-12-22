import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let initialized = false;

export function ensurePdfWorker(): void {
  if (!initialized) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    initialized = true;
  }
}

export async function loadPdfJsDocument(data: Uint8Array | ArrayBuffer, password?: string) {
  ensurePdfWorker();
  const copy = data instanceof Uint8Array ? data.slice() : new Uint8Array(data).slice();
  const task = pdfjsLib.getDocument({
    data: copy,
    password,
    useSystemFonts: true,
  });
  return task.promise;
}

export async function destroyPdfDoc(doc: { cleanup?: (resetStats?: boolean) => Promise<void>; destroy?: () => Promise<void>; loadingTask?: { destroy?: () => Promise<void> } } | null | undefined): Promise<void> {
  if (!doc) return;
  try {
    if (typeof doc.destroy === 'function') await doc.destroy();
    else if (typeof doc.cleanup === 'function') await doc.cleanup();
    else if (typeof doc.loadingTask?.destroy === 'function') await doc.loadingTask.destroy();
  } catch {
    // ignore cleanup failures
  }
}

export { pdfjsLib };
