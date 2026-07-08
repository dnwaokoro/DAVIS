import type { Citation } from '../types';

// We moved the mock data here so it can be "returned" by our fake API
export const mockCitations: Citation[] = [
  {
    id: '1',
    rawText: 'See Roe v. Wade, 410 U.S. 113 (1973).',
    caseName: 'Roe v. Wade',
    reporter: 'U.S.',
    volume: 410,
    page: 113,
    year: 1973,
    court: 'Supreme Court',
    formatted: 'Roe v. Wade, 410 U.S. 113 (1973).',
    formattingIssues: [],
    confidence: 92,
    excerpt: 'The right of privacy, although not expressly described in the Constitution, is nevertheless protected by it...',
    argumentContext: 'Used to support constitutional right to privacy',
    status: 'verified',
  },
  {
    id: '2',
    rawText: 'Miranda v. Arizona, 384 U.S. 436 1966.',
    caseName: 'Miranda v. Arizona',
    reporter: 'U.S.',
    volume: 384,
    page: 436,
    year: 1966,
    court: 'Supreme Court',
    formatted: 'Miranda v. Arizona, 384 U.S. 436 (1966).',
    formattingIssues: ['Missing parentheses around year', 'Period missing after year'],
    confidence: 78,
    excerpt: 'The defendant was identified as the robber by the victim in a group identification procedure...',
    argumentContext: 'Used to support Fifth Amendment protections',
    status: 'warning',
  },
  {
    id: '3',
    rawText: 'Brown v. Board of Educ., 347 U.S. 483 (1954).',
    caseName: 'Brown v. Board of Education',
    reporter: 'U.S.',
    volume: 347,
    page: 483,
    year: 1954,
    court: 'Supreme Court',
    formatted: 'Brown v. Bd. of Educ., 347 U.S. 483 (1954).',
    formattingIssues: ['Court name abbreviation "Educ." should be "Bd. of Educ." per Bluebook Rule 16.4'],
    confidence: 35,
    excerpt: 'We come then to the question presented: Does segregation of children in public schools solely on the basis of color...',
    argumentContext: 'Cited for equal protection — but argument context suggests it may be used for a different legal principle',
    status: 'error',
  },
  {
    id: '4',
    rawText: 'Citizens United v. FEC, 558 U.S. 310 (2010).',
    caseName: 'Citizens United v. Federal Election Commission',
    reporter: 'U.S.',
    volume: 558,
    page: 310,
    year: 2010,
    court: 'Supreme Court',
    formatted: 'Citizens United v. FEC, 558 U.S. 310 (2010).',
    formattingIssues: [],
    confidence: 88,
    excerpt: 'The Government asserts a variety of interests in support of this restriction...',
    argumentContext: 'Used to support First Amendment commercial speech rights',
    status: 'verified',
  },
];

/**
 * Simulates uploading a document and running AI extraction on it.
 */
export const analyzeDocument = async (file: File): Promise<Citation[]> => {
  return new Promise((resolve) => {
    // Simulate a 2.5 second delay for "AI Processing"
    setTimeout(() => {
      resolve(mockCitations);
    }, 2500);
  });
};