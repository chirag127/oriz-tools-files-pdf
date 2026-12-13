import { DownloadIcon, FileArchiveIcon } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { downloadBlob, downloadBytes, type RenderedPdfPage, renderPdfPagesToImages } from '@/lib/browser';
import { isPdfFile, pluralize } from '@/lib/options';
import { createZipBytes } from '@/lib/pdf-ops';
import { baseName, describeFileError, formatBytes } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

type ImageFormatChoice = 'png' | 'jpeg' | 'webp';

interface PreviewPage extends RenderedPdfPage {
  readonly url: string;
}

export default function PdfToImagesTool() {
  const formatId = useId();
  const scaleId = useId();
  const rangeId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<ImageFormatChoice>('png');
  const [scale, setScale] = useState('1.5');
  const [rangeText, setRangeText] = useState('');
  const [pages, setPages] = useState<PreviewPage[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const urls = useRef<string[]>([]);

  function revoke() {
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = [];
  }

  useEffect(() => {
    const held = urls;
    return () => {
      for (const url of held.current) URL.revokeObjectURL(url);
      held.current = [];
    };
  }, []);

  function pick(files: File[]) {
    const picked = files[0];
    if (!picked) return;
    revoke();
    setPages([]);
    setError(null);
    setStatus(null);
    if (!isPdfFile(picked)) {
      setError('Choose a PDF file.');
      return;
    }
    setFile(picked);
  }

  async function handleRender() {
    if (!file) return;
    revoke();
    setPages([]);
    setError(null);
    setBusy(true);
    setProgress(0);
    setStatus('Loading the PDF renderer...');
    try {
      const rendered = await renderPdfPagesToImages(file, {
        format,
        scale: Number(scale),
        quality: 0.9,
        rangeText,
        onProgress: (current, total, pageNumber) => {
          setProgress(Math.round(((current - 1) / total) * 100));
          setStatus(`Rendering page ${pageNumber} (${current} of ${total})...`);
        },
      });
      const withUrls = rendered.map((page) => {
        const url = URL.createObjectURL(page.blob);
        urls.current.push(url);
        return { ...page, url };
      });
      setPages(withUrls);
      setStatus(`Rendered ${pluralize(withUrls.length, 'page')}.`);
    } catch (err) {
      setError(describeFileError(err, file.name));
      setStatus(null);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function handleZip() {
    if (!file || pages.length === 0) return;
    const zip = await createZipBytes(pages.map((page) => ({ name: page.fileName, bytes: page.bytes })));
    downloadBytes(zip, `${baseName(file.name)}-images.zip`, 'application/zip');
  }

  return (
    <div className="space-y-6">
      <FileDrop
        accept="application/pdf,.pdf"
        disabled={busy}
        testId="pdf-to-images-input"
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={file ? `${formatBytes(file.size)}. Pick another to replace it.` : 'One PDF file.'}
        onFiles={pick}
      />

      {file && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-2">
            <Label htmlFor={formatId}>Image format</Label>
            <NativeSelect
              id={formatId}
              className="w-full"
              value={format}
              onChange={(event) => setFormat(event.target.value as ImageFormatChoice)}
            >
              <NativeSelectOption value="png">PNG (sharp text and diagrams)</NativeSelectOption>
              <NativeSelectOption value="jpeg">JPEG (small, works everywhere)</NativeSelectOption>
              <NativeSelectOption value="webp">WebP (smallest)</NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={scaleId}>Resolution</Label>
            <NativeSelect
              id={scaleId}
              className="w-full"
              value={scale}
              onChange={(event) => setScale(event.target.value)}
            >
              <NativeSelectOption value="1">1x (72 DPI, fastest)</NativeSelectOption>
              <NativeSelectOption value="1.5">1.5x (108 DPI, clear reading)</NativeSelectOption>
              <NativeSelectOption value="2">2x (144 DPI, sharp zoom)</NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={rangeId}>Pages to convert (optional)</Label>
            <Input
              id={rangeId}
              value={rangeText}
              placeholder="All pages, or 1-3, 5"
              onChange={(event) => setRangeText(event.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <Button type="button" size="lg" disabled={busy} onClick={() => void handleRender()}>
              {busy ? 'Rendering...' : 'Convert to images'}
            </Button>
          </div>
        </div>
      )}

      {pages.length > 0 && (
        <section className="space-y-3" aria-label="Rendered images">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Images ({pages.length})</h2>
            <Button type="button" onClick={() => void handleZip()}>
              <FileArchiveIcon aria-hidden="true" />
              Download all as ZIP
            </Button>
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((page) => (
              <li key={page.pageNumber} className="space-y-2 rounded-lg border p-2">
                <img
                  src={page.url}
                  alt={`Page ${page.pageNumber} of ${file?.name ?? 'the PDF'}`}
                  width={page.width}
                  height={page.height}
                  className="h-auto w-full rounded border bg-white"
                />
                <p className="text-sm font-medium">Page {page.pageNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {page.width} x {page.height} px · {formatBytes(page.blob.size)}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={() => downloadBlob(page.blob, page.fileName)}
                >
                  <DownloadIcon aria-hidden="true" />
                  Download <span className="sr-only">{page.fileName}</span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ToolMessages error={error} status={status} progress={progress} />
      <PrivacyLine />
    </div>
  );
}
