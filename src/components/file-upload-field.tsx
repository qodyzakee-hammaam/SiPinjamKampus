"use client";

import { useState } from "react";
import { Upload, X } from "lucide-react";
import { uploadStorageFile } from "@/lib/storage/client";
import type { UploadScope } from "@/lib/storage/config";

interface FileUploadFieldProps {
  id: string;
  label: string;
  scope: UploadScope;
  accept: string;
  helperText: string;
  value: string;
  onChange: (url: string) => void;
}

export function FileUploadField({
  id,
  label,
  scope,
  accept,
  helperText,
  value,
  onChange,
}: FileUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const url = await uploadStorageFile(file, scope);
      onChange(url);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "Gagal mengunggah berkas.",
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-slate-900">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={id}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-within:outline-2 focus-within:outline-emerald-700"
        >
          <Upload aria-hidden="true" className="size-4" />
          <span>{uploading ? "Mengunggah…" : "Pilih berkas"}</span>
          <input
            id={id}
            type="file"
            accept={accept}
            disabled={uploading}
            onChange={handleFileChange}
            className="sr-only"
          />
        </label>
        {value ? (
          <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900">
            <span className="max-w-52 truncate">
              {scope === "loan-document" ? "Dokumen PDF terunggah" : value}
            </span>
            <button
              type="button"
              aria-label="Hapus berkas"
              onClick={() => onChange("")}
              className="rounded p-0.5 hover:bg-emerald-100"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        ) : null}
      </div>
      <p className="text-xs text-slate-600">{helperText}</p>
      {uploadError ? (
        <p role="alert" className="text-xs font-medium text-red-800">
          {uploadError}
        </p>
      ) : null}
    </div>
  );
}
