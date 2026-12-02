import { useRef, useState } from 'react';
import { ImageIcon, Loader2, Upload } from 'lucide-react';
import { useUploadImage } from '@/hooks/useAdmin';
import { useTranslation } from '@/i18n';

export interface ImageUploadFieldProps {
  value?: string | null;
  onChange: (url: string | null) => void;
  label?: string;
  hint?: string;
  uploadLabel?: string;
  noImageLabel?: string;
}

export function ImageUploadField({
  value,
  onChange,
  label,
  hint,
  uploadLabel,
  noImageLabel,
}: ImageUploadFieldProps) {
  const { t } = useTranslation();
  const upload = useUploadImage();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(t('common.imageHint'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(t('common.imageHint'));
      return;
    }
    upload.mutate(file, {
      onSuccess: (result) => onChange(result.url),
      onError: () => setError(t('common.errorDescription')),
    });
  };

  return (
    <div>
      {label ? <p className="mb-1.5 text-sm font-medium text-navy-700">{label}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-surface-300 bg-surface-100">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon aria-hidden="true" className="h-6 w-6 text-navy-300" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={upload.isPending}
            className="inline-flex h-10 items-center gap-2 rounded-md border border-surface-300 bg-white px-3.5 text-sm font-medium text-navy transition-colors hover:border-navy-300 hover:bg-surface-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber disabled:opacity-60"
          >
            {upload.isPending ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Upload aria-hidden="true" className="h-4 w-4" />
            )}
            {uploadLabel ?? t('common.uploadImage')}
          </button>
          {value ? (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-danger transition-colors hover:bg-danger-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
            >
              {t('common.delete')}
            </button>
          ) : null}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => handleFile(event.target.files?.[0])}
      />
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>
      ) : (
        <p className="mt-1.5 text-xs text-navy-400">
          {hint ?? t('common.imageHint')}
          {!value && noImageLabel ? ` · ${noImageLabel}` : ''}
        </p>
      )}
    </div>
  );
}
