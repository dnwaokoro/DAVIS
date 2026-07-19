import type {
  AnalysisResult,
  KnowledgeEntry,
  ReviewCandidate,
  ReviewCategory,
  ReviewStatus,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

interface ApiDocument { id: string; name: string }

interface ApiCandidate {
  id: string;
  citation_id?: string;
  category: ReviewCategory;
  document_text: string;
  concern: string;
  explanation: string;
  supporting_quote: string;
  authority_name: string;
  source_url?: string;
  source_page?: string;
  source_paragraph?: string;
  confidence: number;
  suggested_action: string;
  status: ReviewStatus;
  reviewer_note?: string;
}

interface ApiAnalysis {
  document_id: string;
  document_name: string;
  review_confidence: string;
  citations_reviewed: number;
  case_authorities_detected: number;
  authorities_retrieved: number;
  authority_coverage_percent: number;
  review_candidates: number;
  category_counts: Record<string, number>;
  candidate_status_counts: Record<ReviewStatus, number>;
  extraction_summary: {
    citations: number;
    quotations: number;
    parentheticals: number;
    legal_propositions: number;
    headings: number;
    footnotes: number;
  };
  authority_review_status: string;
  scope_notice: string;
  candidates: ApiCandidate[];
}

interface ApiKnowledgeEntry {
  id: string;
  title: string;
  category: KnowledgeEntry['category'];
  content: string;
  last_updated: string;
  is_pinned?: boolean;
}

const endpoint = (path: string) => `${API_BASE_URL}${path}`;

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(endpoint(path), init);
  } catch {
    throw new Error('Cannot reach SoundCite. Make sure the app server is running.');
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = await response.json() as { detail?: string };
      message = payload.detail || message;
    } catch {
      // Retain the status-based fallback for non-JSON responses.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

function toCandidate(candidate: ApiCandidate): ReviewCandidate {
  return {
    id: candidate.id,
    citationId: candidate.citation_id,
    category: candidate.category,
    documentText: candidate.document_text,
    concern: candidate.concern,
    explanation: candidate.explanation,
    supportingQuote: candidate.supporting_quote,
    authorityName: candidate.authority_name,
    sourceUrl: candidate.source_url,
    sourcePage: candidate.source_page,
    sourceParagraph: candidate.source_paragraph,
    confidence: candidate.confidence,
    suggestedAction: candidate.suggested_action,
    status: candidate.status,
    reviewerNote: candidate.reviewer_note,
  };
}

function toAnalysis(analysis: ApiAnalysis): AnalysisResult {
  return {
    documentId: analysis.document_id,
    documentName: analysis.document_name,
    reviewConfidence: analysis.review_confidence,
    citationsReviewed: analysis.citations_reviewed,
    caseAuthoritiesDetected: analysis.case_authorities_detected,
    authoritiesRetrieved: analysis.authorities_retrieved,
    authorityCoveragePercent: analysis.authority_coverage_percent,
    reviewCandidates: analysis.review_candidates,
    categoryCounts: analysis.category_counts,
    candidateStatusCounts: analysis.candidate_status_counts,
    extractionSummary: {
      citations: analysis.extraction_summary.citations,
      quotations: analysis.extraction_summary.quotations,
      parentheticals: analysis.extraction_summary.parentheticals,
      legalPropositions: analysis.extraction_summary.legal_propositions,
      headings: analysis.extraction_summary.headings,
      footnotes: analysis.extraction_summary.footnotes,
    },
    authorityReviewStatus: analysis.authority_review_status,
    scopeNotice: analysis.scope_notice,
    candidates: analysis.candidates.map(toCandidate),
  };
}

async function analyzeUploadedDocument(documentId: string): Promise<AnalysisResult> {
  return toAnalysis(await apiRequest<ApiAnalysis>(`/api/documents/${documentId}/analyze`, { method: 'POST' }));
}

export async function uploadAndAnalyzeDocument(file: File): Promise<AnalysisResult> {
  const body = new FormData();
  body.append('file', file);
  body.append('document_is_public_or_redacted', 'true');
  const document = await apiRequest<ApiDocument>('/api/documents/upload', { method: 'POST', body });
  return analyzeUploadedDocument(document.id);
}

export function reanalyzeDocument(documentId: string): Promise<AnalysisResult> {
  return analyzeUploadedDocument(documentId);
}

export async function getDocumentReview(documentId: string): Promise<AnalysisResult> {
  return toAnalysis(await apiRequest<ApiAnalysis>(`/api/documents/${documentId}/review`));
}

export async function updateReviewCandidate(
  candidateId: string,
  update: { status?: ReviewStatus; reviewerNote?: string },
): Promise<ReviewCandidate> {
  const candidate = await apiRequest<ApiCandidate>(`/api/review-candidates/${candidateId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: update.status, reviewer_note: update.reviewerNote }),
  });
  return toCandidate(candidate);
}

export async function downloadAnalysisReport(documentId: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(endpoint(`/api/documents/${documentId}/export?format=markdown`));
  } catch {
    throw new Error('Cannot reach SoundCite. Make sure the app server is running.');
  }
  if (!response.ok) throw new Error(`Could not export this review (${response.status}).`);

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const suggestedName = disposition.match(/filename="?([^";]+)"?/i)?.[1] ?? 'soundcite-review.md';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = suggestedName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function listKnowledgeEntries(): Promise<KnowledgeEntry[]> {
  const entries = await apiRequest<ApiKnowledgeEntry[]>('/api/knowledge');
  return entries.map((entry) => ({
    id: entry.id,
    title: entry.title,
    category: entry.category,
    content: entry.content,
    lastUpdated: entry.last_updated,
    isPinned: entry.is_pinned,
  }));
}
