import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { unzipSync } from 'fflate';
import { downloadBytes, makePdf, PNG_2X2, pageCount } from './fixtures';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectAccessible(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

async function expectSeo(page: Page, path: string): Promise<void> {
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://oriz.in${path}`);
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((n) => JSON.parse(n.textContent ?? '{}')['@type'] as string));
  expect(types).toEqual(expect.arrayContaining(['BreadcrumbList', 'HowTo', 'FAQPage']));
  await expect(page.getByRole('heading', { name: 'Frequently asked questions' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Related PDF tools' })).toBeVisible();
}

test('home lists all five tools and passes axe', async ({ page }) => {
  await page.goto('/pdf/');
  await expect(page.locator('h1')).toHaveCount(1);
  for (const name of ['Merge PDF', 'Split PDF', 'Compress PDF', 'PDF to Images', 'Images to PDF']) {
    await expect(page.locator('main').getByRole('link', { name: new RegExp(name) })).toBeVisible();
  }
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  await expectAccessible(page);
});

test('merge: two PDFs become one with all pages', async ({ page }) => {
  await page.goto('/pdf/merge/');
  await expectSeo(page, '/pdf/merge/');
  await page.getByTestId('merge-input').setInputFiles([
    { name: 'a.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'A') },
    { name: 'b.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 'B') },
  ]);
  await expect(page.getByText('3 pages')).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Merge 2 PDFs' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('merged.pdf');
  expect(await pageCount(await downloadBytes(download))).toBe(5);
  await expectAccessible(page);
});

test('split: every page as its own file, then all as ZIP', async ({ page }) => {
  await page.goto('/pdf/split/');
  await expectSeo(page, '/pdf/split/');
  await page
    .getByTestId('split-input')
    .setInputFiles({ name: 'report.pdf', mimeType: 'application/pdf', buffer: await makePdf(3, 'R') });
  await expect(page.getByRole('status')).toContainText('3 pages');
  await page.getByLabel('Split mode').selectOption('every');
  await page.getByRole('button', { name: 'Split PDF' }).click();
  await expect(page.getByRole('button', { name: 'Download report-page-3.pdf' })).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download all as ZIP' }).click();
  const download = await downloading;
  const files = unzipSync(new Uint8Array(await downloadBytes(download)));
  expect(Object.keys(files).sort()).toEqual(['report-page-1.pdf', 'report-page-2.pdf', 'report-page-3.pdf']);
  await expectAccessible(page);
});

test('compress: lossless and strong modes produce valid PDFs', async ({ page }) => {
  await page.goto('/pdf/compress/');
  await expectSeo(page, '/pdf/compress/');
  await page
    .getByTestId('compress-input')
    .setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'S') });
  await page.getByRole('button', { name: 'Compress PDF' }).click();
  await expect(page.getByRole('heading', { name: 'Result' })).toBeVisible();
  let downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download scan-compressed\.pdf/ }).click();
  expect(await pageCount(await downloadBytes(await downloading))).toBe(2);

  await page.getByLabel('Compression mode').selectOption('strong');
  await page.getByRole('button', { name: 'Compress PDF' }).click();
  await expect(page.getByRole('heading', { name: 'Result' })).toBeVisible({ timeout: 30_000 });
  downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download scan-compressed\.pdf/ }).click();
  expect(await pageCount(await downloadBytes(await downloading))).toBe(2);
  await expectAccessible(page);
});

test('pdf to images: renders each page and exports a ZIP of PNGs', async ({ page }) => {
  await page.goto('/pdf/pdf-to-images/');
  await expectSeo(page, '/pdf/pdf-to-images/');
  await page
    .getByTestId('pdf-to-images-input')
    .setInputFiles({ name: 'deck.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'D') });
  await page.getByRole('button', { name: 'Convert to images' }).click();
  await expect(page.getByRole('img', { name: /Page 2 of deck\.pdf/ })).toBeVisible({ timeout: 30_000 });
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download all as ZIP' }).click();
  const files = unzipSync(new Uint8Array(await downloadBytes(await downloading)));
  expect(Object.keys(files).sort()).toEqual(['deck-page-1.png', 'deck-page-2.png']);
  const png = files['deck-page-1.png'];
  expect(png && Array.from(png.slice(1, 4))).toEqual([0x50, 0x4e, 0x47]);
  await expectAccessible(page);
});

test('images to PDF: two images become a two-page PDF', async ({ page }) => {
  await page.goto('/pdf/images-to-pdf/');
  await expectSeo(page, '/pdf/images-to-pdf/');
  await page.getByTestId('images-to-pdf-input').setInputFiles([
    { name: 'one.png', mimeType: 'image/png', buffer: PNG_2X2 },
    { name: 'two.png', mimeType: 'image/png', buffer: PNG_2X2 },
  ]);
  await expect(page.getByRole('heading', { name: 'Pages in order (2)' })).toBeVisible();
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Create PDF' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('images.pdf');
  expect(await pageCount(await downloadBytes(download))).toBe(2);
  await expectAccessible(page);
});
