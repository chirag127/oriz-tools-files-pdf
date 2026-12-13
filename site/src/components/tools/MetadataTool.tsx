import { DownloadIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { downloadBytes } from '@/lib/browser';
import { isPdfFile } from '@/lib/options';
import { type PdfMetadata, readPdfMetadata, writePdfMetadata } from '@/lib/pdf-ops';
import { baseName, describeFileError, formatBytes } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

const FIELDS: readonly { key: keyof PdfMetadata; label: string }[] = [
  { key: 'title', label: 'Title' },
  { key: 'author', label: 'Author' },
  { key: 'subject', label: 'Subject' },
  { key: 'keywords', label: 'Keywords (comma separated)' },
  { key: 'creator', label: 'Creator' },
  { key: 'producer', label: 'Producer' },
];

export default function MetadataTool() {
  const baseId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMetadata | null>(null);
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
      const read = await readPdfMetadata(new Uint8Array(await picked.arrayBuffer()));
      setFile(picked);
      setMeta(read);
      setStatus(`Read the fields of ${picked.name}.`);
    } catch (err) {
      setFile(null);
      setMeta(null);
      setError(describeFileError(err, picked.name));
    }
  }

  async function run() {
    if (!file || !meta) return;
    setError(null);
    setBusy(true);
    setStatus('Saving in your browser...');
    try {
      const out = await writePdfMetadata(new Uint8Array(await file.arrayBuffer()), meta);
      const name = `${baseName(file.name)}-metadata.pdf`;
      downloadBytes(out, name, 'application/pdf');
      setStatus(`Saved ${name} (${formatBytes(out.byteLength)}).`);
    } catch (err) {
      setError(describeFileError(err, file.name));
      setStatus(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <FileDrop
        accept="application/pdf,.pdf"
        disabled={busy}
        testId="metadata-input"
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={file ? formatBytes(file.size) : 'One PDF file.'}
        onFiles={(f) => void pick(f)}
      />
      {file && meta && (
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(({ key, label }) => (
            <div key={key} className="grid gap-2">
              <Label htmlFor={`${baseId}-${key}`}>{label}</Label>
              <Input
                id={`${baseId}-${key}`}
                value={meta[key]}
                onChange={(e) => setMeta({ ...meta, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <Button type="button" size="lg" disabled={busy} onClick={() => void run()}>
              <DownloadIcon aria-hidden="true" />
              {busy ? 'Working...' : 'Save metadata'}
            </Button>
          </div>
        </div>
      )}
      <ToolMessages error={error} status={status} />
      <PrivacyLine />
    </div>
  );
}
