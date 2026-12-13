import { readFile } from 'node:fs/promises';
import { PDFDocument, rgb, StandardFonts } from '@cantoo/pdf-lib';
import type { Download } from '@playwright/test';

/** A small PDF with visible text on each page, so renders and compression have real content. */
export async function makePdf(pages: number, label: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 1; i <= pages; i += 1) {
    const page = doc.addPage([300, 400]);
    page.drawText(`${label} page ${i}`, { x: 30, y: 350, size: 18, font, color: rgb(0.1, 0.1, 0.1) });
    page.drawRectangle({ x: 30, y: 60, width: 240, height: 200, color: rgb(0.2, 0.4, 0.8) });
  }
  doc.setTitle(`${label} title`);
  return Buffer.from(await doc.save());
}

// 2x2 PNG.
export const PNG_2X2 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8DwnwEIGGEMAD7eAv9jSuNYAAAAAElFTkSuQmCC',
  'base64',
);

export async function downloadBytes(download: Download): Promise<Buffer> {
  const path = await download.path();
  return readFile(path);
}

export async function pageCount(bytes: Buffer): Promise<number> {
  const doc = await PDFDocument.load(bytes);
  return doc.getPageCount();
}
