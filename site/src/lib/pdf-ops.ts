// Isomorphic PDF manipulation powered by @cantoo/pdf-lib (MIT) and fflate (MIT).
// Heavy libraries are loaded dynamically so initial page JS stays small (<100 KB budget).
import type { PDFDocument } from '@cantoo/pdf-lib';
import { A4_LANDSCAPE, A4_PORTRAIT, LETTER_PORTRAIT, placeOnPage, type Size } from './image-utils';

export type PdfPageSizeMode = 'a4-portrait' | 'a4-landscape' | 'letter-portrait' | 'fit-image';

export interface PdfImageInput {
  readonly bytes: Uint8Array;
  readonly format: 'jpeg' | 'png';
}

export interface CompressLosslessOptions {
  readonly stripMetadata: boolean;
}

export interface ZipEntryInput {
  readonly name: string;
  readonly bytes: Uint8Array;
}

async function loadPdfLib() {
  return import('@cantoo/pdf-lib');
}

export async function getPdfPageCount(bytes: Uint8Array): Promise<number> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}

export async function mergePdfBytes(inputs: readonly Uint8Array[]): Promise<Uint8Array> {
  if (inputs.length < 2) {
    throw new Error('Choose at least two PDF files to merge.');
  }
  const { PDFDocument } = await loadPdfLib();
  const merged = await PDFDocument.create();
  for (const bytes of inputs) {
    const doc = await PDFDocument.load(bytes);
    const pages = await merged.copyPages(doc, doc.getPageIndices());
    for (const page of pages) {
      merged.addPage(page);
    }
  }
  return merged.save({ useObjectStreams: true });
}

export async function splitPdfBytes(
  bytes: Uint8Array,
  groups: readonly (readonly number[])[],
): Promise<Uint8Array[]> {
  if (groups.length === 0) {
    throw new Error('Choose at least one page group to split.');
  }
  const { PDFDocument } = await loadPdfLib();
  const source = await PDFDocument.load(bytes);
  const pageCount = source.getPageCount();
  const outputs: Uint8Array[] = [];

  for (const group of groups) {
    if (group.length === 0) {
      throw new Error('Each split group must contain at least one page.');
    }
    const indices = group.map((pageNumber) => {
      if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > pageCount) {
        throw new RangeError(`Page ${pageNumber} is outside 1..${pageCount}.`);
      }
      return pageNumber - 1;
    });
    const out = await PDFDocument.create();
    const copied = await out.copyPages(source, indices);
    for (const page of copied) {
      out.addPage(page);
    }
    outputs.push(await out.save({ useObjectStreams: true }));
  }

  return outputs;
}

/** Copies document info without replacing the source's dates or keyword text. */
export function copyPdfMetadata(source: PDFDocument, target: PDFDocument): void {
  target.setTitle(source.getTitle() ?? '');
  target.setAuthor(source.getAuthor() ?? '');
  target.setSubject(source.getSubject() ?? '');
  target.setKeywords([source.getKeywords() ?? '']);
  target.setCreator(source.getCreator() ?? '');
  target.setProducer(source.getProducer() ?? '');
  const created = source.getCreationDate();
  const modified = source.getModificationDate();
  if (created) target.setCreationDate(created);
  if (modified) target.setModificationDate(modified);
}

/**
 * Lossless structural compression: copies pages into a fresh PDF with object streams enabled
 * and optionally clears metadata fields. Preserves vector text and searchability.
 */
export async function compressPdfLosslessBytes(
  bytes: Uint8Array,
  options: CompressLosslessOptions = { stripMetadata: true },
): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const source = await PDFDocument.load(bytes, { updateMetadata: false });
  const clean = await PDFDocument.create({ updateMetadata: false });
  const pages = await clean.copyPages(source, source.getPageIndices());
  for (const page of pages) {
    clean.addPage(page);
  }
  if (options.stripMetadata) {
    clean.setTitle('');
    clean.setAuthor('');
    clean.setSubject('');
    clean.setKeywords([]);
    clean.setProducer('');
    clean.setCreator('');
  } else {
    copyPdfMetadata(source, clean);
  }
  return clean.save({ useObjectStreams: true });
}

const DEFAULT_MARGIN_PT = 24;

function resolvePageSize(mode: Exclude<PdfPageSizeMode, 'fit-image'>): Size {
  switch (mode) {
    case 'a4-landscape':
      return A4_LANDSCAPE;
    case 'letter-portrait':
      return LETTER_PORTRAIT;
    default:
      return A4_PORTRAIT;
  }
}

export async function imagesToPdfBytes(
  images: readonly PdfImageInput[],
  pageMode: PdfPageSizeMode,
  marginPt: number = DEFAULT_MARGIN_PT,
): Promise<Uint8Array> {
  if (images.length === 0) {
    throw new Error('Add at least one image.');
  }
  const { PDFDocument } = await loadPdfLib();
  const pdf = await PDFDocument.create();
  for (const item of images) {
    const embedded = item.format === 'png' ? await pdf.embedPng(item.bytes) : await pdf.embedJpg(item.bytes);
    if (pageMode === 'fit-image') {
      const page = pdf.addPage([embedded.width, embedded.height]);
      page.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
    } else {
      const pageSize = resolvePageSize(pageMode);
      const page = pdf.addPage([pageSize.width, pageSize.height]);
      const box = placeOnPage(embedded.width, embedded.height, pageSize, marginPt);
      page.drawImage(embedded, { x: box.x, y: box.y, width: box.width, height: box.height });
    }
  }
  return pdf.save({ useObjectStreams: true });
}

/** Packages multiple binary files into a stored (level 0) ZIP archive using fflate. */
export async function createZipBytes(entries: readonly ZipEntryInput[]): Promise<Uint8Array> {
  if (entries.length === 0) {
    throw new Error('No files to archive.');
  }
  const { zipSync } = await import('fflate');
  const seen = new Map<string, number>();
  const reserved = new Set(entries.map((entry) => entry.name));
  const files: Record<string, [Uint8Array, { level: 0 }]> = Object.create(null);
  for (const entry of entries) {
    let count = seen.get(entry.name) ?? 0;
    let uniqueName = entry.name;
    if (Object.hasOwn(files, uniqueName)) {
      do {
        count += 1;
        uniqueName = deduplicateName(entry.name, count);
      } while (reserved.has(uniqueName) || Object.hasOwn(files, uniqueName));
    }
    seen.set(entry.name, count);
    files[uniqueName] = [entry.bytes, { level: 0 }];
  }
  return zipSync(files);
}

function deduplicateName(name: string, index: number): string {
  const dot = name.lastIndexOf('.');
  if (dot <= 0) return `${name}-${index}`;
  return `${name.slice(0, dot)}-${index}${name.slice(dot)}`;
}

/** Rotates the chosen pages (1-based; empty means all) by a multiple of 90 degrees. */
export async function rotatePdfBytes(
  bytes: Uint8Array,
  angle: 90 | 180 | 270,
  pages: readonly number[] = [],
): Promise<Uint8Array> {
  const { PDFDocument, degrees } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes);
  const all = doc.getPages();
  const targets = pages.length > 0 ? pages : all.map((_, i) => i + 1);
  for (const n of targets) {
    const page = all[n - 1];
    if (!page) throw new RangeError(`Page ${n} is outside 1..${all.length}.`);
    page.setRotation(degrees((page.getRotation().angle + angle) % 360));
  }
  return doc.save({ useObjectStreams: true });
}

/** Keeps only the given 1-based pages, in the given order (delete, extract or reorder). */
export async function keepPagesBytes(bytes: Uint8Array, pages: readonly number[]): Promise<Uint8Array> {
  if (pages.length === 0) throw new Error('Keep at least one page.');
  const { PDFDocument } = await loadPdfLib();
  const source = await PDFDocument.load(bytes);
  const count = source.getPageCount();
  for (const n of pages) {
    if (!Number.isInteger(n) || n < 1 || n > count) throw new RangeError(`Page ${n} is outside 1..${count}.`);
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    source,
    pages.map((n) => n - 1),
  );
  for (const page of copied) out.addPage(page);
  return out.save({ useObjectStreams: true });
}

export type StampPosition = 'bottom-center' | 'bottom-right' | 'top-right';

/** Adds "n / total" page numbers. */
export async function addPageNumbersBytes(
  bytes: Uint8Array,
  position: StampPosition = 'bottom-center',
  start = 1,
): Promise<Uint8Array> {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const total = pages.length + start - 1;
  const size = 10;
  pages.forEach((page, i) => {
    const text = `${i + start} / ${total}`;
    const w = font.widthOfTextAtSize(text, size);
    const { width, height } = page.getSize();
    const x = position === 'bottom-center' ? (width - w) / 2 : width - w - 28;
    const y = position === 'top-right' ? height - 28 : 20;
    page.drawText(text, { x, y, size, font, color: rgb(0.2, 0.2, 0.2) });
  });
  return doc.save({ useObjectStreams: true });
}

/** Draws a diagonal text watermark on every page. */
export async function watermarkPdfBytes(bytes: Uint8Array, text: string, opacity = 0.2): Promise<Uint8Array> {
  const label = text.trim();
  if (!label) throw new Error('Enter watermark text.');
  const { PDFDocument, StandardFonts, rgb, degrees } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    const size = Math.max(12, Math.min(width, height) / Math.max(4, label.length * 0.55));
    const w = font.widthOfTextAtSize(label, size);
    const rad = Math.PI / 4;
    page.drawText(label, {
      x: width / 2 - (Math.cos(rad) * w) / 2 + (Math.sin(rad) * size) / 2,
      y: height / 2 - (Math.sin(rad) * w) / 2 - (Math.cos(rad) * size) / 2,
      size,
      font,
      color: rgb(0.5, 0.5, 0.5),
      opacity,
      rotate: degrees(45),
    });
  }
  return doc.save({ useObjectStreams: true });
}

/** Encrypts a PDF with AES-256. The owner password defaults to the user password. */
export async function protectPdfBytes(
  bytes: Uint8Array,
  userPassword: string,
  ownerPassword?: string,
): Promise<Uint8Array> {
  if (userPassword.length === 0) throw new Error('Enter a password.');
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes);
  doc.encrypt({ userPassword, ownerPassword: ownerPassword || userPassword, algorithm: 'AES-256' });
  return doc.save({ useObjectStreams: false });
}

/** Opens a password protected PDF and rewrites its pages and info fields without encryption. */
export async function unlockPdfBytes(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const source = await PDFDocument.load(bytes, { password });
  const clean = await PDFDocument.create();
  const pages = await clean.copyPages(source, source.getPageIndices());
  for (const page of pages) clean.addPage(page);
  const title = source.getTitle();
  const author = source.getAuthor();
  const subject = source.getSubject();
  const keywords = source.getKeywords();
  if (title) clean.setTitle(title);
  if (author) clean.setAuthor(author);
  if (subject) clean.setSubject(subject);
  if (keywords) clean.setKeywords(keywords.split(/\s*[,;]\s*|\s+/).filter(Boolean));
  return clean.save({ useObjectStreams: true });
}

export interface PdfMetadata {
  readonly title: string;
  readonly author: string;
  readonly subject: string;
  readonly keywords: string;
  readonly creator: string;
  readonly producer: string;
}

/** Reads the document info fields. Missing fields come back as empty strings. */
export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadata> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return {
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    keywords: doc.getKeywords() ?? '',
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
  };
}

/** Writes the document info fields. Empty values clear the field. */
export async function writePdfMetadata(bytes: Uint8Array, meta: PdfMetadata): Promise<Uint8Array> {
  const { PDFDocument } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  doc.setTitle(meta.title);
  doc.setAuthor(meta.author);
  doc.setSubject(meta.subject);
  doc.setKeywords(meta.keywords.split(/\s*,\s*/).filter(Boolean));
  doc.setCreator(meta.creator);
  doc.setProducer(meta.producer);
  doc.setModificationDate(new Date());
  return doc.save({ useObjectStreams: true });
}

export type SignPosition = 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right';

export interface SignOptions {
  /** Typed signature text. Used when no image is given. */
  readonly text?: string;
  /** PNG or JPEG signature image bytes. */
  readonly image?: { readonly bytes: Uint8Array; readonly format: 'png' | 'jpeg' };
  /** 1-based pages to sign. */
  readonly pages: readonly number[];
  readonly position: SignPosition;
  readonly addDate: boolean;
}

/**
 * Places a visible signature (typed name or image) on the chosen pages.
 * This is a visual mark. It is not a cryptographic digital signature.
 */
export async function signPdfBytes(bytes: Uint8Array, options: SignOptions): Promise<Uint8Array> {
  const label = options.text?.trim() ?? '';
  if (!options.image && !label) throw new Error('Type a signature or add a signature image.');
  if (options.pages.length === 0) throw new Error('Choose at least one page to sign.');
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const doc = await PDFDocument.load(bytes);
  const all = doc.getPages();
  const font = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const small = await doc.embedFont(StandardFonts.Helvetica);
  const image = options.image
    ? options.image.format === 'png'
      ? await doc.embedPng(options.image.bytes)
      : await doc.embedJpg(options.image.bytes)
    : null;
  const stamp = new Date().toISOString().slice(0, 10);
  for (const n of options.pages) {
    const page = all[n - 1];
    if (!page) throw new RangeError(`Page ${n} is outside 1..${all.length}.`);
    const { width, height } = page.getSize();
    const margin = 36;
    let boxW: number;
    let boxH: number;
    if (image) {
      const scale = Math.min(160 / image.width, 60 / image.height);
      boxW = image.width * scale;
      boxH = image.height * scale;
    } else {
      const size = 24;
      boxW = font.widthOfTextAtSize(label, size);
      boxH = size;
    }
    const dateH = options.addDate ? 12 : 0;
    const x = options.position.endsWith('left') ? margin : width - margin - boxW;
    const baseY = options.position.startsWith('top') ? height - margin - boxH - dateH : margin + dateH;
    if (image) page.drawImage(image, { x, y: baseY, width: boxW, height: boxH });
    else page.drawText(label, { x, y: baseY, size: boxH, font, color: rgb(0.05, 0.1, 0.4) });
    if (options.addDate) {
      page.drawText(stamp, { x, y: baseY - 12, size: 9, font: small, color: rgb(0.3, 0.3, 0.3) });
    }
  }
  return doc.save({ useObjectStreams: true });
}
