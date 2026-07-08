import React, { useState } from 'react';
import CitationCard from '../components/CitationCard';
import { Citation } from '../types';
import { FileText, AlertTriangle, CheckCircle, XCircle, Filter, Download, RefreshCw } from 'lucide-react';

// Mock data for demo
const mockCitations: Citation[] = [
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

const Review: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'verified' | 'warning' | 'error'>('all');

  const filteredCitations = filter === 'all'
    ? mockCitations
    : mockCitations.filter(c => c.status === filter);

  const stats = {
    total: mockCitations.length,
    verified: mockCitations.filter(c => c.status === 'verified').length,
    warnings: mockCitations.filter(c => c.status === 'warning').length,
    errors: mockCitations.filter(c => c.status === 'error').length,
  };

  return (
    <div className="min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold text-white">Citation Review</h1>
            <p className="mt-1 text-cream/60">Analyzing <span className="font-medium text-cream">legal_brief_draft.pdf</span></p>
          </div>
          <div className="flex items-center gap-3">
            <button className="btn-secondary">
              <RefreshCw className="h-4 w-4" />
              Re-analyze
            </button>
            <button className="btn-primary">
              <Download className="h-4 w-4" />
              Export Report
            </button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="card text-center">
            <div className="flex items-center justify-center gap-2">
              <FileText className="h-5 w-5 text-cream/60" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.total}</p>
                <p className="text-xs text-cream/60">Total Citations</p>
              </div>
            </div>
          </div>
          <div className="card text-center">
            <div className="flex items-center justify-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-400" />
              <div>
                <p className="text-2xl font-bold text-green-400">{stats.verified}</p>
                <p className="text-xs text-cream/60">Verified</p>
              </div>
            </div>
          </div>
          <div className="card text-center">
            <div className="flex items-center justify-center gap-2">
              <AlertTriangle className="h-5 w-5 text-gold" />
              <div>
                <p className="text-2xl font-bold text-gold">{stats.warnings}</p>
                <p className="text-xs text-cream/60">Needs Review</p>
              </div>
            </div>
          </div>
          <div className="card text-center">
            <div className="flex items-center justify-center gap-2">
              <XCircle className="h-5 w-5 text-red-400" />
              <div>
                <p className="text-2xl font-bold text-red-400">{stats.errors}</p>
                <p className="text-xs text-cream/60">Issues Found</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mb-6 flex items-center gap-2">
          <Filter className="mr-2 h-4 w-4 text-cream/60" />
          {(['all', 'verified', 'warning', 'error'] as const).map((f) => {
            const labels = { all: 'All', verified: 'Verified', warning: 'Needs Review', error: 'Issues' };
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200
                  ${filter === f
                    ? 'bg-gold/10 text-gold'
                    : 'text-cream/60 hover:bg-navy-700 hover:text-cream'
                  }`}
              >
                {labels[f]}
              </button>
            );
          })}
        </div>

        {/* Citation Cards */}
        <div className="space-y-4">
          {filteredCitations.map((citation) => (
            <CitationCard key={citation.id} citation={citation} />
          ))}
        </div>

        {filteredCitations.length === 0 && (
          <div className="py-20 text-center">
            <p className="text-lg text-cream/60">No citations match the current filter.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Review;
