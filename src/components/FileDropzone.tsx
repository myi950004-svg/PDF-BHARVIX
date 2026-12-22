import { useRef, useState } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { detectFileCategory, formatBytes } from '../utils/format';

interface FileDropzoneProps {
  accept?: string;
  multiple?: boolean;
  files: File[];
  onFilesChange: (files: File[]) => void;
  title?: string;
  subtitle?: string;
  onLoadSample?: () => void;
  sampleLabel?: string;
  compact?: boolean;
  maxSizeMb?: number;
}

export function FileDropzone({
  accept = '.pdf',
  multiple = false,
  files,
  onFilesChange,
  title = 'Drop files here or click to browse',
  subtitle,
  onLoadSample,
  sampleLabel = 'Try sample PDF',
  compact = false,
  maxSizeMb = 100,
}: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acceptFiles = (list: FileList | null) => {
    if (!list || !list.length) return;
    setError(null);
    const valid: File[] = [];
    for (const f of Array.from(list)) {
      if (f.size > maxSizeMb * 1024 * 1024) {
        setError(`${f.name} exceeds the ${maxSizeMb} MB limit.`);
        continue;
      }
      valid.push(f);
    }
    if (!valid.length) return;
    onFilesChange(multiple ? [...files, ...valid] : [valid[0]]);
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          acceptFiles(e.dataTransfer.files);
        }}
        className={`relative rounded-xl border border-dashed text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600/40 ${
          compact ? 'px-5 py-6' : 'px-6 py-10'
        } ${
          dragging
            ? 'border-red-600 bg-red-50/70 dark:bg-red-950/20'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-400 dark:hover:border-slate-500'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            acceptFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="mx-auto w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center mb-3">
          <Upload className="w-5 h-5" />
        </div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          {subtitle || `Accepted: ${accept === '*/*' ? 'All supported formats' : accept} · Max ${maxSizeMb} MB · Processed locally in browser`}
        </p>

        {onLoadSample && (
          <div className="mt-4">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLoadSample();
              }}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              {sampleLabel}
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
      )}

      {files.length > 0 && (
        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {files.map((file, idx) => (
            <div key={`${file.name}_${idx}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{file.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {detectFileCategory(file)} · {formatBytes(file.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${file.name}`}
                onClick={() => onFilesChange(files.filter((_, i) => i !== idx))}
                className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
