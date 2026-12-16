import React, { useRef } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface FileUploadProps {
  label?: string;
  accept: string;
  hint?: string;
  file: File | null;
  existingFileName?: string | null;
  onChange: (file: File | null) => void;
  error?: string;
  required?: boolean;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  label,
  accept,
  hint,
  file,
  existingFileName,
  onChange,
  error,
  required,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    onChange(selected);
  };

  const displayFileName = file?.name || existingFileName;

  return (
    <div className="w-full">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {label}
          {required && <span className="text-rose-500 ml-0.5">*</span>}
        </label>
      )}
      <div
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex items-center justify-between gap-3 rounded-xl border border-dashed px-4 py-3 cursor-pointer transition-colors',
          error
            ? 'border-rose-400 bg-rose-50/40'
            : displayFileName
              ? 'border-violet-300 bg-violet-50/40'
              : 'border-slate-300 bg-slate-50/60 hover:border-[#4D007D] hover:bg-violet-50/30'
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-[#4D007D]">
            {displayFileName ? <FileText className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">
              {displayFileName || 'Click to upload file'}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {file
                ? `${(file.size / 1024).toFixed(1)} KB — Ready to upload`
                : existingFileName
                  ? 'Current file attached (click to replace)'
                  : hint || 'PDF up to 5 MB'}
            </p>
          </div>
        </div>
        {file && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
              if (inputRef.current) inputRef.current.value = '';
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-white cursor-pointer"
            aria-label="Remove selected file"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />
      {error && <p className="mt-1 text-xs text-rose-600 font-medium">{error}</p>}
    </div>
  );
};
