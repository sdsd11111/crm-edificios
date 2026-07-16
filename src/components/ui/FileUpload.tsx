'use client';

import { useState, useRef } from 'react';

interface FileUploadProps {
  accept?: string;
  onUpload: (file: File) => Promise<void>;
  label?: string;
  currentFile?: { name: string; url: string } | null;
}

export function FileUpload({
  accept = '*',
  onUpload,
  label = 'Subir archivo',
  currentFile,
}: FileUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Create preview for images
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = () => setPreview(reader.result as string);
        reader.readAsDataURL(file);
      }
      await onUpload(file);
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setUploading(false);
    }
  };

  const displayPreview = preview || (currentFile?.url && (currentFile.url.startsWith('data:') || currentFile.url.startsWith('/api/files')) ? currentFile.url : null);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[var(--text-secondary)]">
        {label}
      </label>
      
      {displayPreview && (
        <div className="relative inline-block">
          {displayPreview.startsWith('data:image') || displayPreview.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
            <img
              src={displayPreview}
              alt="Preview"
              className="h-32 w-32 object-cover rounded-lg border border-[var(--border-subtle)]"
            />
          ) : (
            <div className="h-32 w-32 flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card-hover)]">
              <span className="text-sm text-[var(--text-muted)] truncate px-2">
                {currentFile?.name || 'Archivo'}
              </span>
            </div>
          )}
        </div>
      )}
      
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />
      
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="inline-flex items-center gap-2 px-4 py-2 border border-[var(--border-subtle)] rounded-md text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
      >
        {uploading ? 'Subiendo...' : label}
      </button>
    </div>
  );
}
