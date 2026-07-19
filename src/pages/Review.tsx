import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Download,
  FileSearch,
  FileText,
  RefreshCw,
  SearchCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import DocumentUploader from '../components/DocumentUploader';
import ReviewCandidateCard from '../components/ReviewCandidateCard';
import {
  downloadAnalysisReport,
  getDocumentReview,
  reanalyzeDocument,
  updateReviewCandidate,
  uploadAndAnalyzeDocument,
} from '../services/api';
import type { AnalysisResult, ReviewStatus } from '../types';

const Review: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReviewStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const requestedDocumentId = searchParams.get('document');

  useEffect(() => {
    if (!requestedDocumentId) {
      if (analysis) setAnalysis(null);
      return;
    }
    if (analysis?.documentId === requestedDocumentId) return;
    setIsProcessing(true);
    getDocumentReview(requestedDocumentId)
      .then(setAnalysis)
      .catch((loadError) => setError(loadError instanceof Error ? loadError.message : 'The review could not be loaded.'))
      .finally(() => setIsProcessing(false));
  }, [analysis, requestedDocumentId]);

  const handleUpload = async (file: File) => {
    setIsProcessing(true);
    setError('');
    try {
      const result = await uploadAndAnalyzeDocument(file);
      setAnalysis(result);
      setSearchParams({ document: result.documentId }, { replace: true });
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'The document could not be reviewed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReanalyze = async () => {
    if (!analysis) return;
    setIsProcessing(true);
    setError('');
    try {
      setAnalysis(await reanalyzeDocument(analysis.documentId));
    } catch (reanalyzeError) {
      setError(reanalyzeError instanceof Error ? reanalyzeError.message : 'The document could not be re-reviewed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCandidateUpdate = async (
    candidateId: string,
    update: { status?: ReviewStatus; reviewerNote?: string },
  ) => {
    try {
      const updated = await updateReviewCandidate(candidateId, update);
      setAnalysis((current) => current ? {
        ...current,
        candidates: current.candidates.map((candidate) => candidate.id === updated.id ? updated : candidate),
      } : current);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'The reviewer action could not be saved.');
      throw updateError;
    }
  };

  const filteredCandidates = useMemo(() => {
    if (!analysis) return [];
    return analysis.candidates.filter((candidate) =>
      (statusFilter === 'all' || candidate.status === statusFilter)
      && (categoryFilter === 'all' || candidate.category === categoryFilter),
    );
  }, [analysis, statusFilter, categoryFilter]);

  if (!analysis) {
    return (
      <div className="min-h-screen bg-[#fcfbf9] px-6 pb-20 pt-36">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200 bg-brand-light text-brand-gold">
            <FileSearch className="h-6 w-6" />
          </div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-brand-gold">Powered by the Cite.ly engine</p>
          <h1 className="font-serif text-4xl font-semibold tracking-tight text-brand-dark sm:text-5xl">Begin a document review</h1>
          <p className="mx-auto mb-10 mt-5 max-w-2xl leading-7 text-stone-500">
            Upload a public, synthetic, or adequately redacted brief or memorandum. This research prototype compares supported published-case citations and surfaces evidence-backed Review Candidates for you to assess.
          </p>
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 text-left text-sm leading-6 text-amber-950">
            <span className="font-bold">Summer research prototype.</span> Use public or redacted documents only. Do not upload confidential, privileged, sealed, or active client material.
          </div>
          <DocumentUploader onUpload={handleUpload} processing={isProcessing} />
          {isProcessing && <p className="mt-5 text-sm font-medium text-brand-gold">Cite.ly is extracting the document and retrieving cited authorities…</p>}
          {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
          <p className="mt-6 text-xs leading-5 text-stone-400">Nothing is automatically changed. SoundCite provides suggestions for human review, not legal conclusions.</p>
        </div>
      </div>
    );
  }

  const summaryCards = [
    { label: 'Citations extracted', value: analysis.citationsReviewed, icon: FileText },
    { label: 'Authorities retrieved', value: `${analysis.authoritiesRetrieved}/${analysis.caseAuthoritiesDetected}`, icon: BookOpen },
    { label: 'Review Candidates', value: analysis.reviewCandidates, icon: Sparkles },
    { label: 'Evidence coverage', value: `${analysis.authorityCoveragePercent}%`, icon: SearchCheck },
  ];
  const extractionItems = [
    ['Citations', analysis.extractionSummary.citations],
    ['Quotations', analysis.extractionSummary.quotations],
    ['Parentheticals', analysis.extractionSummary.parentheticals],
    ['Propositions', analysis.extractionSummary.legalPropositions],
    ['Headings', analysis.extractionSummary.headings],
    ['Footnotes', analysis.extractionSummary.footnotes],
  ];
  const categories = Object.keys(analysis.categoryCounts);

  return (
    <div className="min-h-screen bg-[#f8f7f4] px-5 pb-20 pt-28 sm:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">Document review summary</p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-brand-dark sm:text-4xl">{analysis.documentName}</h1>
            <div className="mt-3 flex items-center gap-2 text-sm text-stone-600">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              Evidence review confidence: <span className="font-semibold text-brand-dark">{analysis.reviewConfidence}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleReanalyze} disabled={isProcessing} className="btn-secondary px-4 py-2 text-sm disabled:opacity-50">
              <RefreshCw className={`h-4 w-4 ${isProcessing ? 'animate-spin' : ''}`} /> {isProcessing ? 'Reviewing…' : 'Run review again'}
            </button>
            <button onClick={() => downloadAnalysisReport(analysis.documentId).catch((exportError) => setError(exportError.message))} className="btn-primary px-4 py-2 text-sm">
              <Download className="h-4 w-4" /> Export review
            </button>
          </div>
        </header>

        {error && <p className="mb-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}

        <p className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm leading-6 text-amber-950">
          {analysis.scopeNotice}
        </p>

        <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div><p className="text-3xl font-semibold text-brand-dark">{value}</p><p className="mt-1 text-sm text-stone-500">{label}</p></div>
                <Icon className="h-5 w-5 text-brand-gold" />
              </div>
            </div>
          ))}
        </section>

        <section className="mb-7 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Cite.ly extraction</p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-3">
                {extractionItems.map(([label, value]) => <p key={label} className="text-sm text-stone-500"><span className="font-semibold text-brand-dark">{value}</span> {label}</p>)}
              </div>
            </div>
            <p className="max-w-xl rounded-xl bg-brand-light px-4 py-3 text-sm leading-6 text-stone-600">{analysis.authorityReviewStatus}</p>
          </div>
        </section>

        {categories.length > 0 && (
          <section className="mb-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <div key={category} className="rounded-2xl border border-stone-200 bg-white px-4 py-3">
                <p className="text-2xl font-semibold text-brand-dark">{analysis.categoryCounts[category]}</p>
                <p className="text-xs text-stone-500">{category}</p>
              </div>
            ))}
          </section>
        )}

        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 sm:flex-row sm:items-center">
          <p className="mr-auto text-sm font-semibold text-brand-dark">Where should I look first?</p>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'all' | ReviewStatus)} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-600">
            <option value="all">All reviewer statuses</option>
            <option value="pending">Awaiting review</option>
            <option value="team_review">Team review</option>
            <option value="accepted">Accepted</option>
            <option value="dismissed">Dismissed</option>
          </select>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm text-stone-600">
            <option value="all">All categories</option>
            {categories.map((category) => <option key={category} value={category}>{category}</option>)}
          </select>
        </div>

        <div className="space-y-5">
          {filteredCandidates.map((candidate, index) => (
            <ReviewCandidateCard key={candidate.id} candidate={candidate} number={index + 1} onUpdate={handleCandidateUpdate} />
          ))}
          {filteredCandidates.length === 0 && (
            <div className="rounded-3xl border border-stone-200 bg-white px-6 py-16 text-center shadow-sm">
              <ShieldCheck className="mx-auto h-8 w-8 text-brand-gold" />
              <h2 className="mt-4 font-serif text-2xl font-semibold text-brand-dark">No Review Candidates in this view</h2>
              <p className="mx-auto mt-2 max-w-xl leading-6 text-stone-500">
                This is not a declaration that the writing is correct. It means Cite.ly did not surface an evidence-backed suggestion matching the current review filters.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Review;
