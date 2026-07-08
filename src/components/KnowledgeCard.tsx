import React from 'react';
import type { KnowledgeEntry } from '../types';
import { BookOpen, Pin, Clock, Tag } from 'lucide-react';

const categoryColors: Record<string, string> = {
  bluebook: 'bg-blue-50 text-blue-700 border-blue-200',
  procedure: 'bg-purple-50 text-purple-700 border-purple-200',
  formatting: 'bg-brand-light text-brand-gold border-[#e8dcc7]',
  general: 'bg-gray-100 text-gray-700 border-gray-200',
};

const KnowledgeCard: React.FC<{ entry: KnowledgeEntry }> = ({ entry }) => {
  return (
    <div className="card group hover:-translate-y-1 hover:border-brand-gold/30">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-50 border border-gray-100 group-hover:bg-brand-light transition-colors">
            <BookOpen className="h-5 w-5 text-brand-gold" />
          </div>
          <h3 className="font-serif text-lg font-bold text-brand-dark leading-tight group-hover:text-brand-gold transition-colors">
            {entry.title}
          </h3>
        </div>
        {entry.isPinned && <Pin className="h-4 w-4 text-brand-gold fill-brand-gold/20" />}
      </div>

      <p className="mt-4 text-sm leading-relaxed text-gray-600 line-clamp-4">
        {entry.content}
      </p>

      <div className="mt-6 flex items-center gap-3 text-xs text-gray-500 border-t border-gray-100 pt-4">
        <span className="inline-flex items-center gap-1.5">
          <Tag className="h-3.5 w-3.5" />
          <span className={`rounded-md px-2 py-0.5 border font-medium ${categoryColors[entry.category] || categoryColors.general}`}>
            {entry.category.charAt(0).toUpperCase() + entry.category.slice(1)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 ml-auto">
          <Clock className="h-3.5 w-3.5" />
          {new Date(entry.lastUpdated).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
};

export default KnowledgeCard;