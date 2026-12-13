import { DownloadIcon, FileArchiveIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { downloadBytes } from '@/lib/browser';
import { buildSplitGroups, isPdfFile, pluralize, type SplitMode } from '@/lib/options';
import { createZipBytes, getPdfPageCount, splitPdfBytes } from '@/lib/pdf-ops';
import { baseName, describeFileError, formatBytes, groupFileName } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

interface SplitPart {
  readonly name: string;
  readonly bytes: Uint8Array;
  readonly pages: number;
}

export default function SplitTool() {
  const modeId = useId();
  const rangeId = useId();
  const chunkId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [mode, setMode] = useState<SplitMode>('ranges');
  const [rangeText, setRangeText] = useState('');
  const [chunk, setChunk] = useState('2');
  const [parts, setParts] = useState<SplitPart[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function pick(files: File[]) {
    const picked = files[0];
    if (!picked) return;
    setParts([]);
    setError(null);
    setStatus(null);
    if (!isPdfFile(picked)) {
      setError('Choose a PDF file.');
      return;
    }
    try {
      const count = await getPdfPageCount(new Uint8Array(await picked.arrayBuffer()));
      setFile(picked);
      setPageCount(count);
      setStatus(`${picked.name} has ${pluralize(count, 'page')}.`);
    } catch (err) {
      setFile(null);
      setPageCount(0);
      setError(describeFileError(err, picked.name));
    }
  }

  async function handleSplit() {
    if (!file) return;
    const plan = buildSplitGroups(mode, pageCount, rangeText, Number(chunk));
    if (!plan.ok) {
      setError(plan.error);
      return;
    }
    setBusy(true);
    setError(null);
    setStatus('Splitting in your browser...');
    try {
      const outputs = await splitPdfBytes(new Uint8Array(await file.arrayBuffer()), plan.groups);
      const next = outputs.map((bytes, index) => {
        const group = plan.groups[index] ?? [];
        return { name: groupFileName(file.name, group), bytes, pages: group.length };
      });
      setParts(next);
      setStatus(`Created ${pluralize(next.length, 'file')}. Download them below.`);
    } catch (err) {
      setError(describeFileError(err, file.name));
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleZip() {
    if (!file || parts.length === 0) return;
    const zip = await createZipBytes(parts.map((part) => ({ name: part.name, bytes: part.bytes })));
    downloadBytes(zip, `${baseName(file.name)}-split.zip`, 'application/zip');
  }

  return (
    <div className="space-y-6">
      <FileDrop
        accept="application/pdf,.pdf"
        disabled={busy}
        testId="split-input"
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={
          file
            ? `${pluralize(pageCount, 'page')} · ${formatBytes(file.size)}. Pick another to replace it.`
            : 'One PDF file.'
        }
        onFiles={(files) => void pick(files)}
      />

      {file && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={modeId}>Split mode</Label>
            <NativeSelect
              id={modeId}
              className="w-full"
              value={mode}
              onChange={(event) => setMode(event.target.value as SplitMode)}
            >
              <NativeSelectOption value="ranges">Custom page ranges</NativeSelectOption>
              <NativeSelectOption value="every">Every page as its own file</NativeSelectOption>
              <NativeSelectOption value="chunks">Every N pages</NativeSelectOption>
            </NativeSelect>
          </div>
          {mode === 'ranges' && (
            <div className="grid gap-2">
              <Label htmlFor={rangeId}>Page ranges</Label>
              <Input
                id={rangeId}
                value={rangeText}
                placeholder="For example 1-3, 5, 8-"
                onChange={(event) => setRangeText(event.target.value)}
              />
              <p className="text-xs text-muted-foreground">Each comma-separated part becomes one file.</p>
            </div>
          )}
          {mode === 'chunks' && (
            <div className="grid gap-2">
              <Label htmlFor={chunkId}>Pages per file</Label>
              <Input
                id={chunkId}
                type="number"
                inputMode="numeric"
                min={1}
                max={Math.max(1, pageCount)}
                value={chunk}
                onChange={(event) => setChunk(event.target.value)}
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <Button type="button" size="lg" disabled={busy} onClick={() => void handleSplit()}>
              {busy ? 'Splitting...' : 'Split PDF'}
            </Button>
          </div>
        </div>
      )}

      {parts.length > 0 && (
        <section className="space-y-3" aria-label="Split results">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Your files ({parts.length})</h2>
            {parts.length > 1 && (
              <Button type="button" onClick={() => void handleZip()}>
                <FileArchiveIcon aria-hidden="true" />
                Download all as ZIP
              </Button>
            )}
          </div>
          <ul className="divide-y rounded-lg border">
            {parts.map((part) => (
              <li key={part.name} className="flex flex-wrap items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{part.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {pluralize(part.pages, 'page')} · {formatBytes(part.bytes.byteLength)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => downloadBytes(part.bytes, part.name, 'application/pdf')}
                >
                  <DownloadIcon aria-hidden="true" />
                  Download <span className="sr-only">{part.name}</span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ToolMessages error={error} status={status} />
      <PrivacyLine />
    </div>
  );
}
