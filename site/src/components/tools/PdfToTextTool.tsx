import { CopyIcon, DownloadIcon, FileTextIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { downloadBytes, extractPdfText } from '@/lib/browser';
import { isPdfFile, pluralize } from '@/lib/options';
import { baseName, describeFileError, formatBytes } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

export default function PdfToTextTool() {
  const pwId = useId();
  const outId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function pick(files: File[]) {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setStatus(null);
    setText('');
    if (!isPdfFile(picked)) {
      setError('Choose a PDF file.');
      return;
    }
    setFile(picked);
  }

  async function run() {
    if (!file) return;
    setError(null);
    setBusy(true);
    setStatus('Reading the text in your browser...');
    try {
      const result = await extractPdfText(file, password || undefined, (cur, total) =>
        setProgress(Math.round((cur / total) * 100)),
      );
      setText(result.text);
      const hasText = /[^\s]/.test(result.text.replace(/--- Page \d+ ---/g, ''));
      setStatus(
        hasText
          ? `Extracted the text of ${pluralize(result.pageCount, 'page')}.`
          : 'No text found. This PDF may be a scan. This tool does not do OCR.',
      );
    } catch (err) {
      setError(describeFileError(err, file.name));
      setStatus(null);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied the text.');
    } catch {
      setError('Your browser blocked copying. Select the text and copy it by hand.');
    }
  }

  function save() {
    if (!file) return;
    const name = `${baseName(file.name)}.txt`;
    downloadBytes(new TextEncoder().encode(text), name, 'text/plain;charset=utf-8');
    setStatus(`Saved ${name}.`);
  }

  return (
    <div className="space-y-6">
      <FileDrop
        accept="application/pdf,.pdf"
        disabled={busy}
        testId="pdf-to-text-input"
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={file ? formatBytes(file.size) : 'One PDF file.'}
        onFiles={pick}
      />
      {file && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={pwId}>Password (only if the PDF has one)</Label>
            <Input
              id={pwId}
              type="password"
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="button" size="lg" disabled={busy} onClick={() => void run()}>
              <FileTextIcon aria-hidden="true" />
              {busy ? 'Working...' : 'Extract text'}
            </Button>
          </div>
        </div>
      )}
      {text && (
        <div className="space-y-3">
          <Label htmlFor={outId}>Extracted text</Label>
          <textarea
            id={outId}
            readOnly
            value={text}
            data-testid="pdf-to-text-output"
            className="h-72 w-full rounded-md border border-input bg-transparent p-3 font-mono text-sm"
          />
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={() => void copy()}>
              <CopyIcon aria-hidden="true" />
              Copy text
            </Button>
            <Button type="button" onClick={save}>
              <DownloadIcon aria-hidden="true" />
              Download .txt
            </Button>
          </div>
        </div>
      )}
      <ToolMessages error={error} status={status} progress={progress} />
      <PrivacyLine />
    </div>
  );
}
