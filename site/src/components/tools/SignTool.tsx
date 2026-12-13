import { DownloadIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { downloadBytes } from '@/lib/browser';
import { isPdfFile, pluralize } from '@/lib/options';
import { getPdfPageCount, type SignPosition, signPdfBytes } from '@/lib/pdf-ops';
import { baseName, describeFileError, formatBytes, parsePageRanges } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

export default function SignTool() {
  const textId = useId();
  const imageId = useId();
  const pagesId = useId();
  const posId = useId();
  const dateId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [count, setCount] = useState(0);
  const [text, setText] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [pagesText, setPagesText] = useState('');
  const [position, setPosition] = useState<SignPosition>('bottom-right');
  const [addDate, setAddDate] = useState(true);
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
      setStatus(`${picked.name} has ${pluralize(n, 'page')}.`);
    } catch (err) {
      setFile(null);
      setError(describeFileError(err, picked.name));
    }
  }

  async function run() {
    if (!file) return;
    setError(null);
    let pages = [count];
    if (pagesText.trim()) {
      const parsed = parsePageRanges(pagesText, count);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }
      pages = Array.from(new Set(parsed.groups.flat()));
    }
    let signImage: { bytes: Uint8Array; format: 'png' | 'jpeg' } | undefined;
    if (image) {
      const isPng = image.type === 'image/png' || /\.png$/i.test(image.name);
      const isJpg = image.type === 'image/jpeg' || /\.jpe?g$/i.test(image.name);
      if (!isPng && !isJpg) {
        setError('The signature picture must be a PNG or JPG file.');
        return;
      }
      signImage = { bytes: new Uint8Array(await image.arrayBuffer()), format: isPng ? 'png' : 'jpeg' };
    }
    setBusy(true);
    setStatus('Signing in your browser...');
    try {
      const out = await signPdfBytes(new Uint8Array(await file.arrayBuffer()), {
        text,
        image: signImage,
        pages,
        position,
        addDate,
      });
      const name = `${baseName(file.name)}-signed.pdf`;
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
        testId="sign-input"
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={file ? `${pluralize(count, 'page')} · ${formatBytes(file.size)}` : 'One PDF file.'}
        onFiles={(f) => void pick(f)}
      />
      {file && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={textId}>Typed signature</Label>
            <Input
              id={textId}
              value={text}
              placeholder="Your name"
              onChange={(e) => setText(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={imageId}>Or a signature picture (PNG or JPG)</Label>
            <Input
              id={imageId}
              type="file"
              accept="image/png,image/jpeg"
              data-testid="sign-image"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={pagesId}>Pages to sign (blank means the last page)</Label>
            <Input
              id={pagesId}
              value={pagesText}
              placeholder="For example 1, 3-4"
              onChange={(e) => setPagesText(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={posId}>Position</Label>
            <NativeSelect
              id={posId}
              className="w-full"
              value={position}
              onChange={(e) => setPosition(e.target.value as SignPosition)}
            >
              <NativeSelectOption value="bottom-right">Bottom right</NativeSelectOption>
              <NativeSelectOption value="bottom-left">Bottom left</NativeSelectOption>
              <NativeSelectOption value="top-right">Top right</NativeSelectOption>
              <NativeSelectOption value="top-left">Top left</NativeSelectOption>
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              id={dateId}
              type="checkbox"
              className="size-4"
              checked={addDate}
              onChange={(e) => setAddDate(e.target.checked)}
            />
            <Label htmlFor={dateId}>Add today's date under the signature</Label>
          </div>
          <div className="sm:col-span-2">
            <Button type="button" size="lg" disabled={busy} onClick={() => void run()}>
              <DownloadIcon aria-hidden="true" />
              {busy ? 'Working...' : 'Sign PDF'}
            </Button>
          </div>
        </div>
      )}
      <ToolMessages error={error} status={status} />
      <PrivacyLine />
    </div>
  );
}
