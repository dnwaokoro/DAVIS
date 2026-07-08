import React, { useState } from 'react';
import KnowledgeCard from '../components/KnowledgeCard';
import { Search, Filter, BookOpen } from 'lucide-react';
// (Keep your mockKnowledgeBase array exactly as it was)
import type { KnowledgeEntry } from '../types';

const mockKnowledgeBase: KnowledgeEntry[] = [
  { id: '1', title: 'Bluebook Rule 10', category: 'bluebook', content: 'A basic citation consists of...', lastUpdated: '2024-03-15', isPinned: true },
  { id: '2', title: 'Pin Citing', category: 'formatting', content: 'When a particular point...', lastUpdated: '2024-02-20', isPinned: true },
];

const KnowledgeBase: React.FC = () => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = mockKnowledgeBase.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(search.toLowerCase()) || entry.content.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'all' || entry.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const categories = [
    { value: 'all', label: 'All' },
    { value: 'bluebook', label: 'Bluebook' },
    { value: 'formatting', label: 'Formatting' },
    { value: 'procedure', label: 'Procedure' },
    { value: 'general', label: 'General' },
  ];

  return (
    <div className="px-10 py-10 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-bold text-brand-dark">Knowledge Bank</h1>
        <p className="mt-1 text-gray-500">Bluebook rules, formatting guides, and legal writing resources</p>
      </div>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search knowledge base..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 bg-white"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="mr-2 h-4 w-4 text-gray-400" />
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategoryFilter(cat.value)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200
                ${categoryFilter === cat.value
                  ? 'bg-brand-dark text-white'
                  : 'text-gray-500 hover:bg-gray-100 hover:text-brand-dark'
                }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 pb-10">
        {filtered.map((entry) => (
          <KnowledgeCard key={entry.id} entry={entry} />
        ))}
      </div>
    </div>
  );
};

export default KnowledgeBase;