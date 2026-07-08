import React from 'react';
import { KnowledgeEntry } from '../types';
import { BookOpen, Pin, Clock, Tag } from 'lucide-react';

interface KnowledgeCardProps {
  entry: KnowledgeEntry;
}

const categoryColors: Record<string, string> = {
  bluebook: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
  procedure: 'bg-purple-400/10 text-purple-400 border-purple-400/20',
  formatting: 'bg-gold/10 text-gold border-gold/20',
  general: 'bg-cream/10 text-cream border-cream/20',
};

const KnowledgeCard: React.FC<KnowledgeCardProps> = ({ entry }) => {
  return (
    <div className="card group">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-700">
            <BookOpen className="h-4 w-4 text-gold" />
          </div>
          <h3 className="font-serif text-base font-bold text-white group-hover:text-gold transition-colors">
            {entry.title}
          </h3>
        </div>
        {entry.isPinned && (
          <Pin className="h-4 w-4 text-gold" />
        )}
      </div>

      {/* Content */}
      <p className="mt-3 text-sm leading-relaxed text-cream/70 line-clamp-4">
        {entry.content}
      </p>

      {/* Footer */}
      <div className="mt-4 flex items-center gap-3 text-xs text-cream/50">
        <span className="inline-flex items-center gap-1">
          <Tag className="h-3 w-3" />
          <span className={`rounded-full px-2 py-0.5 border ${categoryColors[entry.category] || categoryColors.general}`}>
            {entry.category}
          </span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {new Date(entry.lastUpdated).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
};

export default KnowledgeCard;
