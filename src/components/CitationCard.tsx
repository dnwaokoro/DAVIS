import React from 'react';
import { Citation } from '../types';
import { AlertTriangle, CheckCircle, XCircle, ExternalLink } from 'lucide-react';

interface CitationCardProps {
  citation: Citation;
}

const CitationCard: React.FC<CitationCardProps> = ({ citation }) => {
  const statusConfig = {
    verified: {
      icon: CheckCircle,
      color: 'text-green-400',
      bg: 'bg-green-400/10',
      label: 'Verified',
    },
    warning: {
      icon: AlertTriangle,
      color: 'text-gold',
      bg: 'bg-gold/10',
      label: 'Needs Review',
    },
    error: {
      icon: XCircle,
      color: 'text-red-400',
      bg: 'bg-red-400/10',
      label: 'Issue Found',
    },
    unknown: {
      icon: ExternalLink,
      color: 'text-cream/60',
      bg: 'bg-navy-700',
      label: 'Unknown',
    },
  };

  const config = statusConfig[citation.status];
  const StatusIcon = config.icon;

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <StatusIcon className={`h-5 w-5 ${config.color}`} />
            <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.bg} ${config.color}`}>
              {config.label}
            </span>
          </div>
          <h3 className="mt-2 font-serif text-lg font-bold text-white">
            {citation.caseName}
          </h3>
          <p className="font-mono text-sm text-cream/80">{citation.formatted}</p>
        </div>

        {/* Confidence Score */}
        <div className="flex flex-col items-end">
          <span className="text-xs uppercase tracking-wider text-cream/60">Confidence</span>
          <div className="mt-1 flex h-12 w-12 items-center justify-center rounded-full bg-navy-700 border border-navy-500">
            <span className={`text-sm font-bold ${
              citation.confidence >= 80 ? 'text-green-400' :
              citation.confidence >= 50 ? 'text-gold' :
              'text-red-400'
            }`}>
              {citation.confidence}%
            </span>
          </div>
        </div>
      </div>

      {/* Formatting Issues */}
      {citation.formattingIssues.length > 0 && (
        <div className="mt-4 rounded-lg bg-red-400/10 border border-red-400/20 p-3">
          <p className="text-sm font-medium text-red-400">Formatting Issues:</p>
          <ul className="mt-1 list-disc list-inside text-sm text-red-300/80">
            {citation.formattingIssues.map((issue, i) => (
              <li key={i}>{issue}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Excerpt */}
      {citation.excerpt && (
        <div className="mt-4 rounded-lg bg-navy-700/50 p-3">
          <p className="text-sm font-medium text-cream/60">Relevant Excerpt:</p>
          <p className="mt-1 text-sm italic text-cream/80">"{citation.excerpt}"</p>
        </div>
      )}

      {/* Argument Context */}
      {citation.argumentContext && (
        <div className="mt-3 text-sm text-cream/60">
          <span className="font-medium text-cream/80">Context: </span>
          {citation.argumentContext}
        </div>
      )}
    </div>
  );
};

export default CitationCard;
