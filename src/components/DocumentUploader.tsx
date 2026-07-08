import React, { useCallback, useState } from 'react';
import { Upload, FileText, X, CheckCircle, Loader2 } from 'lucide-react';

interface DocumentUploaderProps {
  onUpload: (file: File) => void;
  processing?: boolean;
}

const DocumentUploader: React.FC<DocumentUploaderProps> = ({ onUpload, processing = false }) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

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
      onUpload(file);
    }
  }, [onUpload]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      onUpload(e.target.files[0]);
    }
  }, [onUpload]);

  const removeFile = () => setSelectedFile(null);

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
            accept=".pdf,.doc,.docx,.txt"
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
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-light">
              <FileText className="h-5 w-5 text-brand-gold" />
            </div>
            <div className="text-left">
              <p className="font-bold text-brand-dark">{selectedFile.name}</p>
              <p className="text-xs text-gray-500">Document ready</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {processing ? (
              <Loader2 className="h-5 w-5 animate-spin text-brand-gold" />
            ) : (
              <CheckCircle className="h-5 w-5 text-green-500" />
            )}
            <button
              onClick={removeFile}
              className="ml-2 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-brand-dark transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentUploader;