export type ReviewCategory =
  | 'Citation Support'
  | 'Parenthetical Accuracy'
  | 'Quotation Verification'
  | 'Argument Support'
  | 'Missing Authority'
  | 'Logical Gap'
  | 'Possible Overstatement'
  | 'Possible Mischaracterization';

export type ReviewStatus = 'pending' | 'accepted' | 'dismissed' | 'team_review';

export interface ReviewCandidate {
  id: string;
  citationId?: string;
  category: ReviewCategory;
  documentText: string;
  concern: string;
  explanation: string;
  supportingQuote: string;
  authorityName: string;
  sourceUrl?: string;
  sourcePage?: string;
  sourceParagraph?: string;
  confidence: number;
  suggestedAction: string;
  status: ReviewStatus;
  reviewerNote?: string;
}

export interface ExtractionSummary {
  citations: number;
  quotations: number;
  parentheticals: number;
  legalPropositions: number;
  headings: number;
  footnotes: number;
}

export interface AnalysisResult {
  documentId: string;
  documentName: string;
  reviewConfidence: string;
  citationsReviewed: number;
  authoritiesRetrieved: number;
  reviewCandidates: number;
  categoryCounts: Record<string, number>;
  estimatedMinutesSaved: number;
  extractionSummary: ExtractionSummary;
  authorityReviewStatus: string;
  candidates: ReviewCandidate[];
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
}

export type PageRoute = 'home' | 'review' | 'knowledge';
