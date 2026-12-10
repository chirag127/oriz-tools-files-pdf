import { ArrowDownIcon, ArrowUpIcon, FileTextIcon, Trash2Icon } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { downloadBytes } from '@/lib/browser';
import { isPdfFile, pluralize, sanitizeFileStem } from '@/lib/options';
import { getPdfPageCount, mergePdfBytes } from '@/lib/pdf-ops';
import { describeFileError, formatBytes, moveItem } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

interface QueuedPdf {
  readonly id: string;
  readonly file: File;
  readonly pages: number | null;
  readonly problem?: string;
}

export default function MergeTool() {
  const nameId = useId();
  const counter = useRef(0);
  const [items, setItems] = useState<QueuedPdf[]>([]);
  const [outputName, setOutputName] = useState('merged');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function addFiles(files: File[]) {
    setError(null);
    setStatus(null);
    const pdfs = files.filter(isPdfFile);
    if (pdfs.length < files.length) {
      setError('Only PDF files can be merged. Other files were skipped.');
    }
    const added = pdfs.map((file) => {
      counter.current += 1;
      return { id: `pdf-${counter.current}`, file, pages: null } satisfies QueuedPdf;
    });
    setItems((prev) => [...prev, ...added]);
    for (const item of added) {
      try {
        const pages = await getPdfPageCount(new Uint8Array(await item.file.arrayBuffer()));
        setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, pages } : entry)));
      } catch (err) {
        const problem = describeFileError(err);
        setItems((prev) => prev.map((entry) => (entry.id === item.id ? { ...entry, problem } : entry)));
      }
    }
  }

  async function handleMerge() {
    if (items.length < 2) {
      setError('Add at least two PDF files to merge.');
      return;
    }
    setBusy(true);
    setError(null);
    setStatus('Reading PDF files in your browser...');
    try {
      const buffers: Uint8Array[] = [];
      for (const item of items) {
        buffers.push(new Uint8Array(await item.file.arrayBuffer()));
      }
      setStatus('Joining pages...');
      const merged = await mergePdfBytes(buffers);
      const fileName = `${sanitizeFileStem(outputName, 'merged')}.pdf`;
      downloadBytes(merged, fileName, 'application/pdf');
      setStatus(`Done. Saved ${fileName} (${formatBytes(merged.byteLength)}).`);
    } catch (err) {
      setError(describeFileError(err));
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  const totalPages = items.reduce((sum, item) => sum + (item.pages ?? 0), 0);

  return (
    <div className="space-y-6">
      <FileDrop
        accept="application/pdf,.pdf"
        multiple
        disabled={busy}
        testId="merge-input"
        label="Choose PDF files or drop them here"
        hint="Pick two or more files. You can add more in steps."
        onFiles={(files) => void addFiles(files)}
      />

      {items.length > 0 && (
        <section aria-labelledby={`${nameId}-list`} className="space-y-3">
          <h2 id={`${nameId}-list`} className="text-lg font-semibold">
            Files in merge order ({items.length}
            {totalPages > 0 ? `, ${pluralize(totalPages, 'page')}` : ''})
          </h2>
          <ol className="divide-y rounded-lg border">
            {items.map((item, index) => (
              <li key={item.id} className="flex flex-wrap items-center gap-3 p-3">
                <FileTextIcon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {index + 1}. {item.file.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    <span>{item.pages === null ? 'Counting pages...' : pluralize(item.pages, 'page')}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatBytes(item.file.size)}</span>
                  </p>
                  {item.problem && <p className="text-sm text-destructive">{item.problem}</p>}
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={`Move ${item.file.name} up`}
                    title="Move up"
                    disabled={index === 0 || busy}
                    onClick={() => setItems((prev) => moveItem(prev, index, index - 1))}
                  >
                    <ArrowUpIcon aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label={`Move ${item.file.name} down`}
                    title="Move down"
                    disabled={index === items.length - 1 || busy}
                    onClick={() => setItems((prev) => moveItem(prev, index, index + 1))}
                  >
                    <ArrowDownIcon aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    aria-label={`Remove ${item.file.name}`}
                    title="Remove"
                    disabled={busy}
                    onClick={() => setItems((prev) => prev.filter((entry) => entry.id !== item.id))}
                  >
                    <Trash2Icon aria-hidden="true" />
                  </Button>
                </div>
              </li>
            ))}
          </ol>

          <div className="grid gap-2 sm:max-w-sm">
            <Label htmlFor={nameId}>Output file name</Label>
            <Input id={nameId} value={outputName} onChange={(event) => setOutputName(event.target.value)} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="lg"
              disabled={busy || items.length < 2}
              onClick={() => void handleMerge()}
            >
              {busy ? 'Merging...' : `Merge ${items.length} PDFs`}
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setItems([]);
                setError(null);
                setStatus(null);
              }}
            >
              Clear list
            </Button>
          </div>
        </section>
      )}

      <ToolMessages error={error} status={status} />
      <PrivacyLine />
    </div>
  );
}
