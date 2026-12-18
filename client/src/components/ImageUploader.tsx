import { useRef, useState, type ChangeEvent } from 'react';
import { Upload, Loader2, Image as ImageIcon } from 'lucide-react';
import { resolveMediaUrl, uploadImageFile } from '../api/client';

interface ImageUploaderProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export function ImageUploader({ value, onChange, label = 'Cover Photo' }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<'cloudinary' | 'local' | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);

    try {
      const result = await uploadImageFile(file);
      onChange(result.url);
      setStorageMode(result.storage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-[#1C1917]">{label}</label>
        {storageMode && (
          <span className="text-[11px] font-medium text-[#2D6A4F]">
            Uploaded via {storageMode === 'cloudinary' ? 'Cloudinary' : 'Local Multer'}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative h-24 w-36 shrink-0 overflow-hidden rounded-xl border border-[#E6DFD3] bg-[#EFE9E0] flex items-center justify-center">
          {value ? (
            <img
              src={resolveMediaUrl(value)}
              alt="Preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-6 w-6 text-[#A8A29E]" />
          )}
        </div>

        <div className="flex-1 w-full space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6CFC3] bg-white px-3 py-1.5 text-xs font-semibold text-[#1C1917] hover:bg-[#FAF7F2] disabled:opacity-60 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  Upload image file
                </>
              )}
            </button>
            <span className="text-xs text-[#78716C]">JPEG, PNG, WebP up to 5 MB</span>
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Or paste an image URL (https://...)"
            className="w-full rounded-lg border border-[#E6DFD3] bg-white px-3 py-1.5 text-xs text-[#1C1917] focus:border-[#B84A27] focus:outline-none"
          />
          {error && <p className="text-xs text-[#991B1B]">{error}</p>}
        </div>
      </div>
    </div>
  );
}
