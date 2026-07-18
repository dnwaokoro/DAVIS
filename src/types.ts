// Shared types for SoundCite
export interface Citation {
  id: string;
  rawText: string;
  caseName: string;
  reporter?: string;
  volume?: number;
  page?: number;
  year?: number;
  court?: string;
  formatted: string;
  formattingIssues: string[];
  confidence: number; // 0-100, how well the cited authority supports the argument
  excerpt?: string;
  argumentContext?: string;
  status: 'verified' | 'warning' | 'error' | 'unknown';
  supportLevel?: 'supported' | 'weak' | 'misleading';
  supportConfidence?: number;
  supportExplanation?: string;
  existenceStatus?: 'verified' | 'not_found' | 'invalid_reporter' | 'ambiguous' | 'unable_to_verify' | 'skipped';
  existenceDetails?: {
    caseName?: string;
    caseNameShort?: string;
    docketNumber?: string;
    dateDecision?: string;
    volume?: number;
    reporter?: string;
    page?: number;
    court?: string;
    absoluteUrl?: string;
  };
}

export interface KnowledgeEntry {
  id: string;
  title: string;
  category: 'bluebook' | 'procedure' | 'formatting' | 'general';
  content: string;
  lastUpdated: string;
  isPinned?: boolean;
}

export interface UploadedDocument {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadDate: string;
  status: 'uploaded' | 'processing' | 'complete' | 'error';
  citations?: Citation[];
}

export type PageRoute = 'home' | 'review' | 'knowledge';
