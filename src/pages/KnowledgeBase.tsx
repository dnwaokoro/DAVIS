import React, { useState } from 'react';
import KnowledgeCard from '../components/KnowledgeCard';
import { KnowledgeEntry } from '../types';
import { Search, Filter, BookOpen, Grid, List } from 'lucide-react';

// Mock data for demo
const mockKnowledgeBase: KnowledgeEntry[] = [
  {
    id: '1',
    title: 'Bluebook Rule 10: Basic Citation Components',
    category: 'bluebook',
    content: 'A basic citation consists of four components: (1) the case name, (2) the volume number, (3) the reporter abbreviation, (4) the page number, and (5) the year in parentheses. Example: Roe v. Wade, 410 U.S. 113 (1973). Always check that the case name is properly abbreviated per Bluebook Table T1.',
    lastUpdated: '2024-03-15',
    isPinned: true,
  },
  {
    id: '2',
    title: 'Pin Citing to Specific Pages',
    category: 'formatting',
    content: 'When a particular point is supported by a specific page of a case, use a pinpoint citation. Add "at" followed by the page number after the primary citation: Brown v. Bd. of Educ., 347 U.S. 483, 495 (1954). For multiple pages, use "at 495-96". Avoid pin citations that span more than 5 pages.',
    lastUpdated: '2024-02-20',
    isPinned: true,
  },
  {
    id: '3',
    title: 'Using Signal Words: See, See Also, Cf.',
    category: 'bluebook',
    content: 'Signal words indicate the relationship between your proposition and the authority. "See" means the authority clearly supports the proposition. "See also" indicates support but is less direct. "Cf." (compare) suggests the authority supports a different proposition that is analogous enough to be useful. Use "But see" when the authority contradicts your proposition.',
    lastUpdated: '2024-03-01',
  },
  {
    id: '4',
    title: 'Case Name Abbreviations (Table T1)',
    category: 'formatting',
    content: 'Common abbreviations: "Association" → "Ass\'n", "Company" → "Co.", "Commission" → "Comm\'n", "Corporation" → "Corp.", "Educational" → "Educ.", "Board" → "Bd.", "University" → "Univ.", "v." remains unabbreviated in all citations. Always consult Bluebook Table T1 for the complete list.',
    lastUpdated: '2024-01-10',
  },
  {
    id: '5',
    title: 'Citing Federal Rules of Civil Procedure',
    category: 'procedure',
    content: 'Federal Rules of Civil Procedure are cited as: Fed. R. Civ. P. 12(b)(6). Always use the abbreviated form "Fed. R. Civ. P." Never use "F.R.Civ.P." or "Federal Rules of Civil Procedure" in the citation itself. Include the specific rule and subdivision.',
    lastUpdated: '2024-02-28',
  },
  {
    id: '6',
    title: 'Shepardizing and citator checks',
    category: 'general',
    content: 'Always verify that cited cases are still good law. Use Shepard\'s Citations (Lexis) or KeyCite (Westlaw) to check for subsequent history. Look for: overruling, reversing, modifying, or negative treatment. A case marked as "overruled" should generally not be cited as binding authority.',
    lastUpdated: '2024-03-10',
  },
];

const KnowledgeBase: React.FC = () => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const filtered = mockKnowledgeBase.filter(entry => {
    const matchesSearch = entry.title.toLowerCase().includes(search.toLowerCase()) ||
                         entry.content.toLowerCase().includes(search.toLowerCase());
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
    <div className="min-h-screen py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-white">Knowledge Bank</h1>
          <p className="mt-1 text-cream/60">Bluebook rules, formatting guides, and legal writing resources</p>
        </div>

        {/* Search & Filter */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/40" />
            <input
              type="text"
              placeholder="Search knowledge base..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-10"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="mr-2 h-4 w-4 text-cream/60" />
            {categories.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategoryFilter(cat.value)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all duration-200
                  ${categoryFilter === cat.value
                    ? 'bg-gold/10 text-gold'
                    : 'text-cream/60 hover:bg-navy-700 hover:text-cream'
                  }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => (
            <KnowledgeCard key={entry.id} entry={entry} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="py-20 text-center">
            <BookOpen className="mx-auto h-12 w-12 text-cream/30" />
            <p className="mt-4 text-lg text-cream/60">No entries match your search.</p>
            <button
              onClick={() => { setSearch(''); setCategoryFilter('all'); }}
              className="mt-4 text-sm text-gold hover:underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBase;
