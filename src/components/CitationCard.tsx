import React from 'react';
import type { Citation } from '../types';
import { TriangleAlert, CheckCircle, XCircle, ExternalLink } from 'lucide-react';

interface CitationCardProps {
  citation: Citation;
}

const CitationCard: React.FC<CitationCardProps> = ({ citation }) => {
  const statusConfig = {
    verified: {
      icon: CheckCircle,
      color: 'text-green-600',
      bg: 'bg-green-50 border-green-100',
      label: 'Verified',
    },
    warning: {
      icon: TriangleAlert,
      color: 'text-amber-600',
      bg: 'bg-amber-50 border-amber-100',
      label: 'Needs Review',
    },
    error: {
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50 border-red-100',
      label: 'Issue Found',
    },
    unknown: {
      icon: ExternalLink,
      color: 'text-gray-600',
      bg: 'bg-gray-100 border-gray-200',
      label: 'Unknown',
    },
  };

  const config = statusConfig[citation.status];
  const StatusIcon = config.icon;
  const authorityPath = citation.existenceDetails?.absoluteUrl;
  const authorityUrl = authorityPath
    ? authorityPath.startsWith('http') ? authorityPath : `https://www.courtlistener.com${authorityPath}`
    : undefined;

  return (
    <div className="card group relative">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold border ${config.bg} ${config.color}`}>
              <StatusIcon className="h-3.5 w-3.5" />
              {config.label}
            </span>
          </div>
          <h3 className="font-serif text-xl font-bold text-brand-dark">
            {citation.caseName}
          </h3>
          <p className="font-mono text-sm text-gray-500 mt-1 bg-gray-50 inline-block px-2 py-1 rounded">{citation.formatted}</p>
        </div>

        {/* Confidence Score */}
        <div className="flex flex-col items-end">
          <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold mb-1">Confidence</span>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-50 border border-gray-200 shadow-inner">
            <span className={`text-sm font-bold ${
              citation.confidence >= 80 ? 'text-green-600' :
              citation.confidence >= 50 ? 'text-amber-600' :
              'text-red-600'
            }`}>
              {citation.confidence}%
            </span>
          </div>
        </div>
      </div>

      {citation.formattingIssues.length > 0 && (
        <div className="mt-4 rounded-lg bg-red-50 border border-red-100 p-3">
          <p className="text-xs font-bold text-red-800 uppercase tracking-wide">Formatting Issues:</p>
          <ul className="mt-1 list-disc list-inside text-sm text-red-600">
            {citation.formattingIssues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      {(citation.existenceStatus || citation.supportLevel) && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {citation.existenceStatus && (
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Authority check</p>
              <div className="mt-1 flex items-center justify-between gap-3 text-sm text-gray-700">
                <span className="capitalize">{citation.existenceStatus.replaceAll('_', ' ')}</span>
                {authorityUrl && (
                  <a
                    href={authorityUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand-gold hover:underline"
                  >
                    Source <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
          {citation.supportLevel && (
            <div className="rounded-lg border border-gray-100 bg-gray-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-400">Argument support</p>
              <p className="mt-1 text-sm capitalize text-gray-700">
                {citation.supportLevel}
                {citation.supportConfidence !== undefined && ` · ${citation.supportConfidence}% confidence`}
              </p>
              {citation.supportExplanation && (
                <p className="mt-1 text-xs leading-relaxed text-gray-500">{citation.supportExplanation}</p>
              )}
            </div>
          )}
        </div>
      )}

      {citation.excerpt && (
        <div className="mt-4 rounded-lg bg-gray-50 p-4 border border-gray-100 relative">
          <div className="absolute top-0 left-0 w-1 h-full bg-brand-gold rounded-l-lg"></div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-1">Relevant Excerpt</p>
          <p className="text-sm italic text-gray-700 leading-relaxed">"{citation.excerpt}"</p>
        </div>
      )}

      {citation.argumentContext && (
        <div className="mt-3 text-sm text-gray-600 border-t border-gray-100 pt-3">
          <span className="font-semibold text-brand-dark">Context: </span>
          {citation.argumentContext}
        </div>
      )}
    </div>
  );
};

export default CitationCard;
