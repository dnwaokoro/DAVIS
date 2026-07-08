import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import CitationCard from '../components/CitationCard';
import DocumentUploader from '../components/DocumentUploader';
import type { Citation } from '../types';
import { mockCitations, analyzeDocument } from '../services/mockAiService';
import { FileText, TriangleAlert, CheckCircle, XCircle, Filter, Download, RefreshCw } from 'lucide-react';

const Review: React.FC = () => {
  const location = useLocation();
  const state = location.state as { citations?: Citation[], fileName?: string } | null;
  
  const [citations, setCitations] = useState<Citation[]>(state?.citations || []);
  const [fileName, setFileName] = useState<string>(state?.fileName || '');
  const [isProcessing, setIsProcessing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'verified' | 'warning' | 'error'>('all');

  const handleUpload = async (file: File) => {
    setIsProcessing(true);
    setFileName(file.name);
    try {
      const extractedCitations = await analyzeDocument(file);
      setCitations(extractedCitations);
    } catch (error) {
      console.error("Failed to process document", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const filteredCitations = filter === 'all'
    ? citations
    : citations.filter(c => c.status === filter);

  const stats = {
    total: citations.length,
    verified: citations.filter(c => c.status === 'verified').length,
    warnings: citations.filter(c => c.status === 'warning').length,
    errors: citations.filter(c => c.status === 'error').length,
  };

  // If no document is uploaded, show the uploader screen
  if (citations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full px-10 py-20 text-center">
        <h2 className="font-serif text-3xl font-bold text-brand-dark mb-4">Upload a Document to Begin</h2>
        <p className="text-gray-500 mb-10 max-w-md">Upload your legal brief or memorandum to automatically extract and analyze citations.</p>
        <div className="w-full max-w-2xl">
          <DocumentUploader onUpload={handleUpload} processing={isProcessing} />
        </div>
      </div>
    );
  }

  return (
    <div className="px-10 py-10 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-3xl font-bold text-brand-dark">Citation Review</h1>
          <p className="mt-1 text-gray-500">Analyzing <span className="font-medium text-brand-dark">{fileName}</span></p>
        </div>
        <div className="flex items-center gap-3">
          <button className="btn-secondary px-4 py-2 text-sm bg-white border border-gray-200 text-brand-dark hover:bg-gray-50">
            <RefreshCw className="h-4 w-4" />
            Re-analyze
          </button>
          <button className="btn-primary px-4 py-2 text-sm">
            <Download className="h-4 w-4" />
            Export Report
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="card text-center flex items-center justify-center gap-3 py-4">
          <FileText className="h-6 w-6 text-gray-400" />
          <div className="text-left">
            <p className="text-2xl font-bold text-brand-dark leading-none">{stats.total}</p>
            <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide">Total</p>
          </div>
        </div>
        <div className="card text-center flex items-center justify-center gap-3 py-4 border-l-4 border-l-green-500">
          <CheckCircle className="h-6 w-6 text-green-500" />
          <div className="text-left">
            <p className="text-2xl font-bold text-brand-dark leading-none">{stats.verified}</p>
            <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide">Verified</p>
          </div>
        </div>
        <div className="card text-center flex items-center justify-center gap-3 py-4 border-l-4 border-l-amber-500">
          <TriangleAlert className="h-6 w-6 text-amber-500" />
          <div className="text-left">
            <p className="text-2xl font-bold text-brand-dark leading-none">{stats.warnings}</p>
            <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide">Review</p>
          </div>
        </div>
        <div className="card text-center flex items-center justify-center gap-3 py-4 border-l-4 border-l-red-500">
          <XCircle className="h-6 w-6 text-red-500" />
          <div className="text-left">
            <p className="text-2xl font-bold text-brand-dark leading-none">{stats.errors}</p>
            <p className="text-xs text-gray-500 mt-1 uppercase tracking-wide">Issues</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex items-center gap-2 border-b border-gray-100 pb-4">
        <Filter className="mr-2 h-4 w-4 text-gray-400" />
        {(['all', 'verified', 'warning', 'error'] as const).map((f) => {
          const labels = { all: 'All Citations', verified: 'Verified', warning: 'Needs Review', error: 'Formatting Issues' };
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200
                ${filter === f
                  ? 'bg-brand-light text-brand-gold border border-brand-gold/20'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-brand-dark'
                }`}
            >
              {labels[f]}
            </button>
          );
        })}
      </div>

      {/* Citation Cards */}
      <div className="space-y-4 pb-10">
        {filteredCitations.map((citation) => (
          <CitationCard key={citation.id} citation={citation} />
        ))}
        {filteredCitations.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-gray-500">No citations match the current filter.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Review;