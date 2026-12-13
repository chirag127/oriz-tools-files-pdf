import { LockOpenIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { downloadBytes } from '@/lib/browser';
import { isPdfFile } from '@/lib/options';
import { unlockPdfBytes } from '@/lib/pdf-ops';
import { baseName, describeUnlockError, formatBytes } from '@/lib/pdf-utils';
import { FileDrop, PrivacyLine, ToolMessages } from './shared';

export default function UnlockTool() {
  const pwId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function pick(files: File[]) {
    const picked = files[0];
    if (!picked) return;
    setError(null);
    setStatus(null);
    if (!isPdfFile(picked)) {
      setError('Choose a PDF file.');
      return;
    }
    setFile(picked);
  }

  async function run() {
    if (!file) return;
    setError(null);
    if (password.length === 0) {
      setError('Enter the password.');
      return;
    }
    setBusy(true);
    setStatus('Unlocking in your browser...');
    try {
      const out = await unlockPdfBytes(new Uint8Array(await file.arrayBuffer()), password);
      const name = `${baseName(file.name)}-unlocked.pdf`;
      downloadBytes(out, name, 'application/pdf');
      setStatus(`Saved ${name} (${formatBytes(out.byteLength)}).`);
    } catch (err) {
      setError(describeUnlockError(err, file.name));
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
        testId="unlock-input"
        label={file ? `Selected: ${file.name}` : 'Choose a PDF or drop it here'}
        hint={file ? formatBytes(file.size) : 'One password protected PDF.'}
        onFiles={pick}
      />
      {file && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={pwId}>Password</Label>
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
              <LockOpenIcon aria-hidden="true" />
              {busy ? 'Working...' : 'Unlock PDF'}
            </Button>
          </div>
        </div>
      )}
      <ToolMessages error={error} status={status} />
      <PrivacyLine />
    </div>
  );
}
