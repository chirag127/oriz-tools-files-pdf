// Browser-only helpers for downloading files, decoding images, and rendering PDF pages with pdf.js.
import { copyPdfMetadata } from './pdf-ops';
import { baseName, joinTextItems, parsePageRanges } from './pdf-utils';

export function downloadBytes(bytes: Uint8Array, fileName: string, mimeType: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  downloadBlob(new Blob([copy], { type: mimeType }), fileName);
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Your browser could not encode ${mimeType}.`));
        }
      },
      mimeType,
      quality,
    );
  });
}

export interface NormalizedPdfImage {
  readonly bytes: Uint8Array;
  readonly format: 'jpeg' | 'png';
}

/**
 * Converts a browser File (JPEG, PNG, WebP, GIF, BMP) into raw JPEG or PNG bytes
 * ready for @cantoo/pdf-lib embedding. JPEG and PNG pass through directly.
 */
export async function normalizeImageForPdf(file: File): Promise<NormalizedPdfImage> {
  if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), format: 'jpeg' };
  }
  if (file.type === 'image/png' || /\.png$/i.test(file.name)) {
    return { bytes: new Uint8Array(await file.arrayBuffer()), format: 'png' };
  }

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not open a 2D canvas in this browser.');
    ctx.drawImage(bitmap, 0, 0);
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    return { bytes: new Uint8Array(await pngBlob.arrayBuffer()), format: 'png' };
  } finally {
    bitmap.close();
  }
}

export interface RenderedPdfPage {
  readonly pageNumber: number;
  readonly fileName: string;
  readonly width: number;
  readonly height: number;
  readonly blob: Blob;
  readonly bytes: Uint8Array;
}

export interface RenderPdfOptions {
  readonly format: 'png' | 'jpeg' | 'webp';
  readonly scale: number;
  readonly quality: number;
  readonly rangeText: string;
  readonly onProgress?: (current: number, total: number, pageNumber: number) => void;
}

async function loadPdfJs() {
  const [pdfjs, workerModule] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
  return pdfjs;
}

/** pdf.js font and decoder assets, copied to public/pdfjs/ by scripts/copy-pdfjs-assets.ts. */
function pdfJsAssetOptions() {
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  return {
    standardFontDataUrl: `${base}pdfjs/standard_fonts/`,
    wasmUrl: `${base}pdfjs/wasm/`,
    useWorkerFetch: true,
  };
}

export async function renderPdfPagesToImages(
  file: File,
  options: RenderPdfOptions,
): Promise<RenderedPdfPage[]> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, ...pdfJsAssetOptions() });
  const doc = await loadingTask.promise;

  try {
    let pageNumbers: number[];
    if (options.rangeText.trim().length === 0) {
      pageNumbers = Array.from({ length: doc.numPages }, (_, index) => index + 1);
    } else {
      const parsed = parsePageRanges(options.rangeText, doc.numPages);
      if (!parsed.ok) {
        throw new Error(parsed.error);
      }
      pageNumbers = Array.from(new Set(parsed.groups.flat()));
    }

    const mimeType = `image/${options.format}`;
    const ext = options.format === 'jpeg' ? 'jpg' : options.format;
    const stem = baseName(file.name);
    const results: RenderedPdfPage[] = [];

    for (let i = 0; i < pageNumbers.length; i += 1) {
      const pageNumber = pageNumbers[i];
      if (pageNumber === undefined) continue;
      options.onProgress?.(i + 1, pageNumbers.length, pageNumber);
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: options.scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not open a 2D canvas in this browser.');
      if (options.format === 'jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const qualityArg = options.format === 'png' ? undefined : options.quality;
      const blob = await canvasToBlob(canvas, mimeType, qualityArg);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      results.push({
        pageNumber,
        fileName: `${stem}-page-${pageNumber}.${ext}`,
        width: canvas.width,
        height: canvas.height,
        blob,
        bytes,
      });
      page.cleanup();
    }

    return results;
  } finally {
    await loadingTask.destroy();
  }
}

export interface RasterCompressOptions {
  readonly scale: number;
  readonly quality: number;
  readonly stripMetadata: boolean;
  readonly onProgress?: (current: number, total: number) => void;
}

/**
 * Strong browser-only compression for image-heavy and scanned PDFs:
 * renders each page to JPEG at the chosen scale and quality, then rebuilds a PDF at original page dimensions.
 */
export async function compressPdfRasterBytes(
  file: File,
  options: RasterCompressOptions,
): Promise<Uint8Array> {
  const [pdfjs, { PDFDocument }] = await Promise.all([loadPdfJs(), import('@cantoo/pdf-lib')]);
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, ...pdfJsAssetOptions() });
  const doc = await loadingTask.promise;

  try {
    const outPdf = await PDFDocument.create({ updateMetadata: false });
    if (!options.stripMetadata) {
      // pdf.js takes ownership of its input buffer; read a fresh one only when needed.
      const source = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
      copyPdfMetadata(source, outPdf);
    }
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      options.onProgress?.(pageNumber, doc.numPages);
      const page = await doc.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: options.scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.ceil(renderViewport.width));
      canvas.height = Math.max(1, Math.ceil(renderViewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not open a 2D canvas in this browser.');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport: renderViewport }).promise;
      const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', options.quality);
      const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
      const embedded = await outPdf.embedJpg(jpegBytes);
      const outPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });
      page.cleanup();
    }

    if (options.stripMetadata) {
      outPdf.setTitle('');
      outPdf.setAuthor('');
      outPdf.setSubject('');
      outPdf.setKeywords([]);
      outPdf.setProducer('');
      outPdf.setCreator('');
    }
    return outPdf.save({ useObjectStreams: true });
  } finally {
    await loadingTask.destroy();
  }
}

export interface ExtractedText {
  readonly pageCount: number;
  readonly text: string;
}

/** Pulls the text layer out of a PDF with pdf.js. Scanned PDFs without a text layer give empty pages. */
export async function extractPdfText(
  file: File,
  password?: string,
  onProgress?: (current: number, total: number) => void,
): Promise<ExtractedText> {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data, password, ...pdfJsAssetOptions() });
  const doc = await loadingTask.promise;
  try {
    const parts: string[] = [];
    for (let n = 1; n <= doc.numPages; n += 1) {
      onProgress?.(n, doc.numPages);
      const page = await doc.getPage(n);
      const content = await page.getTextContent();
      const items = content.items.filter(
        (item): item is (typeof content.items)[number] & { str: string } => 'str' in item,
      );
      parts.push(joinTextItems(items));
      page.cleanup();
    }
    return { pageCount: doc.numPages, text: parts.map((p, i) => `--- Page ${i + 1} ---\n${p}`).join('\n\n') };
  } finally {
    await loadingTask.destroy();
  }
}
