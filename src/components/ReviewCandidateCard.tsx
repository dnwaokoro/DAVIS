import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  MessageSquare,
  Pin,
  Quote,
  X,
} from 'lucide-react';
import type { ReviewCandidate, ReviewStatus } from '../types';

interface Props {
  candidate: ReviewCandidate;
  number: number;
  onUpdate: (id: string, update: { status?: ReviewStatus; reviewerNote?: string }) => Promise<void>;
}

const statusLabel: Record<ReviewStatus, string> = {
  pending: 'Awaiting review',
  accepted: 'Accepted for review',
  dismissed: 'Dismissed',
  team_review: 'Team review',
};

const ReviewCandidateCard: React.FC<Props> = ({ candidate, number, onUpdate }) => {
  const [showNote, setShowNote] = useState(Boolean(candidate.reviewerNote));
  const [note, setNote] = useState(candidate.reviewerNote ?? '');
  const [busy, setBusy] = useState(false);

  const apply = async (update: { status?: ReviewStatus; reviewerNote?: string }) => {
    setBusy(true);
    try {
      await onUpdate(candidate.id, update);
    } finally {
      setBusy(false);
    }
  };

  const confidenceLabel = candidate.confidence >= 80 ? 'High confidence' : candidate.confidence >= 60 ? 'Medium confidence' : 'Low confidence';

  return (
    <article className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-stone-100 bg-stone-50/70 px-6 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-stone-400">Review Candidate #{number}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl font-semibold text-brand-dark">{candidate.category}</h2>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
              {statusLabel[candidate.status]}
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200 bg-white px-4 py-2 text-right">
          <p className="text-xs font-semibold text-brand-dark">{confidenceLabel}</p>
          <p className="text-sm text-stone-500">{candidate.confidence}%</p>
        </div>
      </div>

      <div className="space-y-6 px-6 py-6">
        <section>
          <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-stone-400">Document text</p>
          <p className="border-l-2 border-brand-gold pl-4 font-serif text-[17px] leading-7 text-stone-700">{candidate.documentText}</p>
        </section>

        <div className="grid gap-5 lg:grid-cols-2">
          <section>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-stone-400">What was found</p>
            <p className="leading-6 text-stone-800">{candidate.concern}</p>
          </section>
          <section>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-stone-400">Why it was flagged</p>
            <p className="leading-6 text-stone-600">{candidate.explanation}</p>
          </section>
        </div>

        <section className="rounded-2xl border border-stone-200 bg-[#fbfaf8] p-5">
          <div className="mb-3 flex items-center gap-2 text-brand-gold">
            <Quote className="h-4 w-4" />
            <p className="text-[11px] font-bold uppercase tracking-[0.16em]">Supporting evidence</p>
          </div>
          <blockquote className="font-serif text-[16px] leading-7 text-stone-700">“{candidate.supportingQuote}”</blockquote>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3 text-sm">
            <p className="font-semibold text-stone-700">
              {candidate.authorityName}
              {candidate.sourcePage && <span className="font-normal text-stone-500"> · Page {candidate.sourcePage}</span>}
              {candidate.sourceParagraph && <span className="font-normal text-stone-500"> · Paragraph {candidate.sourceParagraph}</span>}
            </p>
            {candidate.sourceUrl && (
              <a href={candidate.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brand-gold hover:text-brand-gold-hover">
                Open authority <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </section>

        <section className="rounded-2xl bg-brand-light px-5 py-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-gold">Suggested human review</p>
          <p className="mt-2 text-sm leading-6 text-stone-700">{candidate.suggestedAction}</p>
        </section>

        {showNote && (
          <section>
            <label htmlFor={`note-${candidate.id}`} className="mb-2 block text-xs font-semibold text-stone-600">Reviewer note</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <textarea
                id={`note-${candidate.id}`}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                className="input-field min-h-20 flex-1 resize-y text-sm"
                placeholder="Add context for yourself or your team…"
              />
              <button disabled={busy} onClick={() => apply({ reviewerNote: note })} className="btn-secondary self-end px-4 py-2 text-sm disabled:opacity-50">Save note</button>
            </div>
          </section>
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t border-stone-100 bg-stone-50/60 px-6 py-4">
        <button disabled={busy} onClick={() => apply({ status: 'accepted' })} className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50">
          <Check className="h-4 w-4" /> Accept
        </button>
        <button disabled={busy} onClick={() => apply({ status: 'dismissed' })} className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 disabled:opacity-50">
          <X className="h-4 w-4" /> Dismiss
        </button>
        <button disabled={busy} onClick={() => setShowNote((value) => !value)} className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-sm font-semibold text-stone-600 hover:bg-stone-100 disabled:opacity-50">
          <MessageSquare className="h-4 w-4" /> Add note
        </button>
        <button disabled={busy} onClick={() => apply({ status: 'team_review' })} className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50">
          <Pin className="h-4 w-4" /> Team review
        </button>
      </div>
    </article>
  );
};

export default ReviewCandidateCard;
