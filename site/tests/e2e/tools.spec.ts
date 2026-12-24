import AxeBuilder from '@axe-core/playwright';
import { PDFDocument } from '@cantoo/pdf-lib';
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
  await page.goto('/tools/files/pdf/');
  await expect(page.locator('h1')).toHaveCount(1);
  for (const name of ['Merge PDF', 'Split PDF', 'Compress PDF', 'PDF to Images', 'Images to PDF']) {
    await expect(page.locator('main').getByRole('link', { name: new RegExp(name) })).toBeVisible();
  }
  await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  await expectAccessible(page);
});

test('merge: two PDFs become one with all pages', async ({ page }) => {
  await page.goto('/tools/files/pdf/merge/');
  await expectSeo(page, '/tools/files/pdf/merge/');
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
  await page.goto('/tools/files/pdf/split/');
  await expectSeo(page, '/tools/files/pdf/split/');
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
  await page.goto('/tools/files/pdf/compress/');
  await expectSeo(page, '/tools/files/pdf/compress/');
  await page
    .getByTestId('compress-input')
    .setInputFiles({ name: 'scan.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'S') });
  await page.getByLabel('Remove document info').uncheck();
  await page.getByRole('button', { name: 'Compress PDF' }).click();
  await expect(page.getByRole('heading', { name: 'Result' })).toBeVisible();
  let downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download scan-compressed\.pdf/ }).click();
  const lossless = await PDFDocument.load(await downloadBytes(await downloading), { updateMetadata: false });
  expect(lossless.getPageCount()).toBe(2);
  expect(lossless.getTitle()).toBe('S title');

  await page.getByLabel('Compression mode').selectOption('strong');
  await page.getByRole('button', { name: 'Compress PDF' }).click();
  await expect(page.getByRole('heading', { name: 'Result' })).toBeVisible({ timeout: 30_000 });
  downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download scan-compressed\.pdf/ }).click();
  const strong = await PDFDocument.load(await downloadBytes(await downloading), { updateMetadata: false });
  expect(strong.getPageCount()).toBe(2);
  expect(strong.getTitle()).toBe('S title');
  await expectAccessible(page);
});

test('pdf to images: renders each page and exports a ZIP of PNGs', async ({ page }) => {
  await page.goto('/tools/files/pdf/pdf-to-images/');
  await expectSeo(page, '/tools/files/pdf/pdf-to-images/');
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
  await page.goto('/tools/files/pdf/images-to-pdf/');
  await expectSeo(page, '/tools/files/pdf/images-to-pdf/');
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

test('protect then unlock: round trip with the right password', async ({ page }) => {
  await page.goto('/tools/files/pdf/protect/');
  await expectSeo(page, '/tools/files/pdf/protect/');
  await page
    .getByTestId('protect-input')
    .setInputFiles({ name: 'doc.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'P') });
  await page.getByLabel('Password', { exact: true }).fill('s3cret');
  await page.getByLabel('Confirm password').fill('s3cret');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Protect PDF' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('doc-protected.pdf');
  const locked = await downloadBytes(download);
  expect(locked.toString('latin1')).toContain('/Encrypt');

  await page.goto('/tools/files/pdf/unlock/');
  await expectSeo(page, '/tools/files/pdf/unlock/');
  await page
    .getByTestId('unlock-input')
    .setInputFiles({ name: 'doc-protected.pdf', mimeType: 'application/pdf', buffer: locked });
  await page.getByLabel('Password', { exact: true }).fill('wrong');
  await page.getByRole('button', { name: 'Unlock PDF' }).click();
  await expect(page.getByText('The password is not correct')).toBeVisible();
  await page.getByLabel('Password', { exact: true }).fill('s3cret');
  const unlocking = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unlock PDF' }).click();
  const open = await downloadBytes(await unlocking);
  expect(await pageCount(open)).toBe(2);
  await expectAccessible(page);
});

test('metadata: edit the title', async ({ page }) => {
  await page.goto('/tools/files/pdf/metadata/');
  await expectSeo(page, '/tools/files/pdf/metadata/');
  await page
    .getByTestId('metadata-input')
    .setInputFiles({ name: 'm.pdf', mimeType: 'application/pdf', buffer: await makePdf(1, 'M') });
  const title = page.getByLabel('Title');
  await expect(title).toHaveValue('M title');
  await title.fill('Changed');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save metadata' }).click();
  const out = await downloadBytes(await downloading);
  const doc = await PDFDocument.load(out);
  expect(doc.getTitle()).toBe('Changed');
  await expectAccessible(page);
});

test('sign: typed signature makes a signed copy', async ({ page }) => {
  await page.goto('/tools/files/pdf/sign/');
  await expectSeo(page, '/tools/files/pdf/sign/');
  await page
    .getByTestId('sign-input')
    .setInputFiles({ name: 's.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'S') });
  await page.getByLabel('Typed signature').fill('Jane Doe');
  const downloading = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Sign PDF' }).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe('s-signed.pdf');
  expect(await pageCount(await downloadBytes(download))).toBe(2);
  await expectAccessible(page);
});

test('pdf to text: shows the page text', async ({ page }) => {
  await page.goto('/tools/files/pdf/pdf-to-text/');
  await expectSeo(page, '/tools/files/pdf/pdf-to-text/');
  await page
    .getByTestId('pdf-to-text-input')
    .setInputFiles({ name: 't.pdf', mimeType: 'application/pdf', buffer: await makePdf(2, 'Hello') });
  await page.getByRole('button', { name: 'Extract text' }).click();
  await expect(page.getByTestId('pdf-to-text-output')).toHaveValue(/Hello page 1[\s\S]*Hello page 2/);
  await expectAccessible(page);
});
