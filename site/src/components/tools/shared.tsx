import { CircleAlertIcon, UploadIcon } from 'lucide-react';
import { type DragEvent, useId, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface FileDropProps {
  readonly accept: string;
  readonly label: string;
  readonly hint: string;
  readonly multiple?: boolean;
  readonly disabled?: boolean;
  readonly testId: string;
  readonly onFiles: (files: File[]) => void;
}

export function FileDrop({
  accept,
  label,
  hint,
  multiple = false,
  disabled,
  testId,
  onFiles,
}: FileDropProps) {
  const id = useId();
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const files = Array.from(event.dataTransfer.files);
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  }

  return (
    <label
      htmlFor={id}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'flex w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-muted/40 px-4 py-8 text-center transition-colors hover:bg-muted focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 motion-reduce:transition-none sm:px-6 sm:py-10',
        dragging && 'border-primary bg-muted',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <UploadIcon className="size-8 text-muted-foreground" aria-hidden="true" />
      <span className="max-w-full text-base font-medium break-words">{label}</span>
      <span className="max-w-full text-sm leading-relaxed break-words text-muted-foreground">{hint}</span>
      <input
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        data-testid={testId}
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          if (files.length > 0) onFiles(files);
          event.target.value = '';
        }}
      />
    </label>
  );
}

interface ToolMessagesProps {
  readonly error: string | null;
  readonly status: string | null;
  readonly progress?: number | null;
}

export function ToolMessages({ error, status, progress }: ToolMessagesProps) {
  return (
    <div className="min-w-0 space-y-3 break-words">
      {error && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {typeof progress === 'number' && <Progress value={progress} aria-label="Progress" />}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
        {status}
      </p>
    </div>
  );
}

export function PrivacyLine() {
  return (
    <p className="text-xs text-muted-foreground">
      Your files are processed on this device. Nothing is uploaded.
    </p>
  );
}
