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
      if (file.type === 'application/pdf' || file.type.includes('word') || file.type === 'text/plain') {
        setSelectedFile(file);
        onUpload(file);
      }
    }
  }, [onUpload]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
      onUpload(e.target.files[0]);
    }
  }, [onUpload]);

  const removeFile = () => {
    setSelectedFile(null);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="w-full">
      {!selectedFile ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`relative rounded-xl border-2 border-dashed p-12 text-center transition-all duration-200
            ${dragActive
              ? 'border-gold bg-gold/5'
              : 'border-navy-500 bg-navy-800/50 hover:border-navy-400 hover:bg-navy-800'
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
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-700">
              <Upload className="h-8 w-8 text-gold" />
            </div>
            <div>
              <p className="text-lg font-medium text-white">
                Drop your legal document here
              </p>
              <p className="mt-1 text-sm text-cream/60">
                or click to browse &middot; PDF, DOCX, TXT
              </p>
            </div>
            {processing && (
              <div className="flex items-center gap-2 text-gold">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Processing document...</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between rounded-xl border border-navy-500 bg-navy-800 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-700">
              <FileText className="h-5 w-5 text-gold" />
            </div>
            <div>
              <p className="font-medium text-white">{selectedFile.name}</p>
              <p className="text-sm text-cream/60">{formatFileSize(selectedFile.size)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {processing ? (
              <Loader2 className="h-5 w-5 animate-spin text-gold" />
            ) : (
              <CheckCircle className="h-5 w-5 text-green-400" />
            )}
            <button
              onClick={removeFile}
              className="ml-2 rounded-lg p-2 text-cream/60 hover:bg-navy-700 hover:text-white transition-colors"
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
