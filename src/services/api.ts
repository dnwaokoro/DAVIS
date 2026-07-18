import type { Citation, KnowledgeEntry } from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

interface ApiCitation {
  id: string;
  raw_text: string;
  case_name: string;
  reporter?: string;
  volume?: number;
  page?: number;
  year?: number;
  court?: string;
  formatted?: string;
  formatting_issues?: string[];
  confidence: number;
  excerpt?: string;
  argument_context?: string;
  status: string;
  support_level?: string;
  support_confidence?: number;
  support_explanation?: string;
  existence_status?: string;
  existence_details?: {
    case_name?: string;
    case_name_short?: string;
    docket_number?: string;
    date_decision?: string;
    volume?: number;
    reporter?: string;
    page?: number;
    court?: string;
    absolute_url?: string;
  };
}

interface ApiDocument {
  id: string;
  name: string;
}

interface ApiAnalysis {
  document_id: string;
  total_citations: number;
  verified: number;
  warnings: number;
  errors: number;
  citations: ApiCitation[];
}

interface ApiKnowledgeEntry {
  id: string;
  title: string;
  category: KnowledgeEntry['category'];
  content: string;
  last_updated: string;
  is_pinned?: boolean;
}

export interface AnalysisResult {
  documentId: string;
  citations: Citation[];
}

const endpoint = (path: string) => `${API_BASE_URL}${path}`;

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(endpoint(path), init);
  } catch {
    throw new Error('Cannot reach the SoundCite API. Make sure the backend is running on port 8000.');
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const payload = await response.json() as { detail?: string };
      message = payload.detail || message;
    } catch {
      // Keep the status-based fallback when the server does not return JSON.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

function normalizeStatus(status: string): Citation['status'] {
  return ['verified', 'warning', 'error', 'unknown'].includes(status)
    ? status as Citation['status']
    : 'unknown';
}

function toCitation(citation: ApiCitation): Citation {
  const supportLevel = ['supported', 'weak', 'misleading'].includes(citation.support_level ?? '')
    ? citation.support_level as Citation['supportLevel']
    : undefined;
  const existenceStatus = ['verified', 'not_found', 'invalid_reporter', 'ambiguous', 'unable_to_verify', 'skipped'].includes(citation.existence_status ?? '')
    ? citation.existence_status as Citation['existenceStatus']
    : undefined;

  return {
    id: citation.id,
    rawText: citation.raw_text,
    caseName: citation.case_name,
    reporter: citation.reporter,
    volume: citation.volume,
    page: citation.page,
    year: citation.year,
    court: citation.court,
    formatted: citation.formatted || citation.raw_text,
    formattingIssues: citation.formatting_issues ?? [],
    confidence: citation.confidence,
    excerpt: citation.excerpt,
    argumentContext: citation.argument_context,
    status: normalizeStatus(citation.status),
    supportLevel,
    supportConfidence: citation.support_confidence,
    supportExplanation: citation.support_explanation,
    existenceStatus,
    existenceDetails: citation.existence_details ? {
      caseName: citation.existence_details.case_name,
      caseNameShort: citation.existence_details.case_name_short,
      docketNumber: citation.existence_details.docket_number,
      dateDecision: citation.existence_details.date_decision,
      volume: citation.existence_details.volume,
      reporter: citation.existence_details.reporter,
      page: citation.existence_details.page,
      court: citation.existence_details.court,
      absoluteUrl: citation.existence_details.absolute_url,
    } : undefined,
  };
}

async function analyzeUploadedDocument(documentId: string): Promise<AnalysisResult> {
  const analysis = await apiRequest<ApiAnalysis>(`/api/documents/${documentId}/analyze`, {
    method: 'POST',
  });

  return {
    documentId: analysis.document_id,
    citations: analysis.citations.map(toCitation),
  };
}

export async function uploadAndAnalyzeDocument(file: File): Promise<AnalysisResult> {
  const body = new FormData();
  body.append('file', file);

  const document = await apiRequest<ApiDocument>('/api/documents/upload', {
    method: 'POST',
    body,
  });

  return analyzeUploadedDocument(document.id);
}

export function reanalyzeDocument(documentId: string): Promise<AnalysisResult> {
  return analyzeUploadedDocument(documentId);
}

export async function downloadAnalysisReport(documentId: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(endpoint(`/api/documents/${documentId}/export?format=markdown`));
  } catch {
    throw new Error('Cannot reach the SoundCite API. Make sure the backend is running on port 8000.');
  }

  if (!response.ok) {
    throw new Error(`Could not export this report (${response.status}).`);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') ?? '';
  const suggestedName = disposition.match(/filename="?([^";]+)"?/i)?.[1] ?? 'soundcite-report.md';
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
