import { DownloadIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { downloadBytes } from '@/lib/browser';
import { isPdfFile, pluralize } from '@/lib/options';
import {
  addPageNumbersBytes,
  getPdfPageCount,
  keepPagesBytes,
  rotatePdfBytes,
  type StampPosition,
  watermarkPdfBytes,
} from '@/lib/pdf-ops';
import { baseName, describeFileError, formatBytes, parsePageRanges } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

export type PageToolKind = 'rotate' | 'delete' | 'extract' | 'reorder' | 'page-numbers' | 'watermark';

const ACTION: Record<PageToolKind, string> = {
  rotate: 'Rotate PDF',
  delete: 'Delete pages',
  extract: 'Extract pages',
  reorder: 'Reorder pages',
  'page-numbers': 'Add page numbers',
  watermark: 'Add watermark',
};

function flatPages(
  text: string,
  count: number,
): { ok: true; pages: number[] } | { ok: false; error: string } {
  const r = parsePageRanges(text, count);
  return r.ok ? { ok: true, pages: r.groups.flat() } : r;
}

export default function PageTool({ kind }: { kind: PageToolKind }) {
  const aId = useId();
  const bId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(0);
  const [pagesText, setPagesText] = useState('');
  const [angle, setAngle] = useState('90');
  const [position, setPosition] = useState<StampPosition>('bottom-center');
  const [text, setText] = useState('CONFIDENTIAL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function pick(files: File[]) {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setStatus(null);
    if (!isPdfFile(picked)) {
      setError('Choose a PDF file.');
      return;
    }
    try {
      const n = await getPdfPageCount(new Uint8Array(await picked.arrayBuffer()));
      setFile(picked);
      setCount(n);
      if (kind === 'reorder') setPagesText(Array.from({ length: n }, (_, i) => n - i).join(', '));
      setStatus(`${picked.name} has ${pluralize(n, 'page')}.`);
    } catch (err) {
      setFile(null);
      setError(describeFileError(err, picked.name));
    }
  }

  async function run() {
    if (!file) return;
    setError(null);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let selected: number[] = [];
    if (kind !== 'page-numbers' && kind !== 'watermark' && (pagesText.trim() || kind !== 'rotate')) {
      const p = flatPages(pagesText, count);
      if (!p.ok) {
        setError(p.error);
        return;
      }
      selected = p.pages;
    }
    setBusy(true);
    setStatus('Working in your browser...');
    try {
      let out: Uint8Array;
      if (kind === 'rotate') out = await rotatePdfBytes(bytes, Number(angle) as 90 | 180 | 270, selected);
      else if (kind === 'delete') {
        const drop = new Set(selected);
        const keep = Array.from({ length: count }, (_, i) => i + 1).filter((n) => !drop.has(n));
        out = await keepPagesBytes(bytes, keep);
      } else if (kind === 'extract' || kind === 'reorder') out = await keepPagesBytes(bytes, selected);
      else if (kind === 'page-numbers') out = await addPageNumbersBytes(bytes, position);
      else out = await watermarkPdfBytes(bytes, text);
      const name = `${baseName(file.name)}-${kind}.pdf`;
      downloadBytes(out, name, 'application/pdf');
      setStatus(`Saved ${name} (${formatBytes(out.byteLength)}).`);
    } catch (err) {
      setError(describeFileError(err, file.name));
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  const pageLabel: Partial<Record<PageToolKind, [string, string]>> = {
    rotate: ['Pages to rotate (blank means all)', 'For example 1, 3-4'],
    delete: ['Pages to delete', 'For example 2, 5-7'],
    extract: ['Pages to keep', 'For example 1-3, 6'],
    reorder: ['New page order', 'For example 3, 1, 2'],
  };
  const pl = pageLabel[kind];

  return (
    <div className="space-y-6">
      <FileDrop
        accept="application/pdf,.pdf"
        disabled={busy}
        testId={`${kind}-input`}
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={file ? `${pluralize(count, 'page')} · ${formatBytes(file.size)}` : 'One PDF file.'}
        onFiles={(f) => void pick(f)}
      />
      {file && (
        <div className="grid gap-4 sm:grid-cols-2">
          {kind === 'rotate' && (
            <div className="grid gap-2">
              <Label htmlFor={bId}>Rotation</Label>
              <NativeSelect
                id={bId}
                className="w-full"
                value={angle}
                onChange={(e) => setAngle(e.target.value)}
              >
                <NativeSelectOption value="90">90° clockwise</NativeSelectOption>
                <NativeSelectOption value="180">180°</NativeSelectOption>
                <NativeSelectOption value="270">90° counter-clockwise</NativeSelectOption>
              </NativeSelect>
            </div>
          )}
          {pl && (
            <div className="grid gap-2">
              <Label htmlFor={aId}>{pl[0]}</Label>
              <Input
                id={aId}
                value={pagesText}
                placeholder={pl[1]}
                onChange={(e) => setPagesText(e.target.value)}
              />
            </div>
          )}
          {kind === 'page-numbers' && (
            <div className="grid gap-2">
              <Label htmlFor={bId}>Position</Label>
              <NativeSelect
                id={bId}
                className="w-full"
                value={position}
                onChange={(e) => setPosition(e.target.value as StampPosition)}
              >
                <NativeSelectOption value="bottom-center">Bottom center</NativeSelectOption>
                <NativeSelectOption value="bottom-right">Bottom right</NativeSelectOption>
                <NativeSelectOption value="top-right">Top right</NativeSelectOption>
              </NativeSelect>
            </div>
          )}
          {kind === 'watermark' && (
            <div className="grid gap-2">
              <Label htmlFor={aId}>Watermark text</Label>
              <Input id={aId} value={text} onChange={(e) => setText(e.target.value)} />
            </div>
          )}
          <div className="sm:col-span-2">
            <Button type="button" size="lg" disabled={busy} onClick={() => void run()}>
              <DownloadIcon aria-hidden="true" />
              {busy ? 'Working...' : ACTION[kind]}
            </Button>
          </div>
        </div>
      )}
      <ToolMessages error={error} status={status} />
      <PrivacyLine />
    </div>
  );
}
