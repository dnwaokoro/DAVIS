import React, { useCallback, useState } from 'react';
import { Upload, FileText, X, CheckCircle, Loader2, ShieldAlert } from 'lucide-react';

interface DocumentUploaderProps {
  onUpload: (file: File) => void;
  processing?: boolean;
}

const DocumentUploader: React.FC<DocumentUploaderProps> = ({ onUpload, processing = false }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [confirmedSafeUpload, setConfirmedSafeUpload] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setConfirmedSafeUpload(false);
    }
  }, []);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      setConfirmedSafeUpload(false);
    }
  }, []);

  const removeFile = () => {
    setSelectedFile(null);
    setConfirmedSafeUpload(false);
  };

  return (
    <div className="w-full">
      {!selectedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative rounded-2xl border-2 border-dashed p-12 text-center transition-all duration-200
            ${dragActive
              ? 'border-brand-gold bg-brand-light'
              : 'border-gray-300 bg-gray-50 hover:border-brand-gold hover:bg-brand-light/50'
            }`}
        >
          <input
            type="file"
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
            onChange={handleChange}
            accept=".pdf,.docx,.txt"
            disabled={processing}
          />

          <div className="flex flex-col items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm border border-gray-100">
              <Upload className="h-8 w-8 text-brand-gold" />
            </div>
            <div>
              <p className="text-lg font-bold text-brand-dark">
                Drop your legal document here
              </p>
              <p className="mt-1 text-sm text-gray-500">
                or click to browse &middot; PDF, DOCX, TXT
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-light">
                <FileText className="h-5 w-5 text-brand-gold" />
              </div>
              <div className="min-w-0 text-left">
                <p className="truncate font-bold text-brand-dark">{selectedFile.name}</p>
                <p className="text-xs text-gray-500">Selected for research-prototype review</p>
              </div>
            </div>
            {processing ? (
              <Loader2 className="h-5 w-5 animate-spin text-brand-gold" />
            ) : (
              <button
                type="button"
                onClick={removeFile}
                aria-label="Remove selected document"
                className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-brand-dark"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <input
              type="checkbox"
              checked={confirmedSafeUpload}
              onChange={(event) => setConfirmedSafeUpload(event.target.checked)}
              disabled={processing}
              className="mt-1 h-4 w-4 rounded border-stone-300 text-brand-gold focus:ring-brand-gold"
            />
            <span className="text-sm leading-6 text-stone-700">
              I confirm this document is public, synthetic, or adequately redacted and contains no confidential or privileged client information.
            </span>
          </label>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 text-xs text-stone-500">
              <ShieldAlert className="h-4 w-4 text-amber-700" /> Do not upload active client files.
            </p>
            <button
              type="button"
              onClick={() => selectedFile && onUpload(selectedFile)}
              disabled={!confirmedSafeUpload || processing}
              className="btn-primary justify-center px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              {processing ? 'Reviewing document…' : 'Analyze public document'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentUploader;
