import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  FileSearch,
  MessageSquareText,
  SearchCheck,
  ShieldCheck,
  Upload,
} from 'lucide-react';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const steps = [
    {
      number: '01',
      icon: Upload,
      title: 'Upload legal writing',
      text: 'Briefs, motions, memoranda, law review articles, and judicial opinion drafts in PDF, DOCX, or TXT.',
    },
    {
      number: '02',
      icon: FileSearch,
      title: 'Extract the legal structure',
      text: 'Cite.ly identifies citations, quotations, parentheticals, propositions, headings, and footnotes.',
    },
    {
      number: '03',
      icon: SearchCheck,
      title: 'Compare cited authorities',
      text: 'Retrieved opinions are compared with how quotations, holdings, and propositions are used in the document.',
    },
    {
      number: '04',
      icon: MessageSquareText,
      title: 'Review the candidates',
      text: 'Every suggestion explains what was found, why it was flagged, and which source language supports it.',
    },
  ];

  return (
    <div className="bg-[#fbfaf8] text-brand-dark">
      <section className="relative min-h-[820px] overflow-hidden border-b border-stone-200 px-6 pb-20 pt-36">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(180,134,72,0.13),transparent_34%)]" />
        <div className="pointer-events-none absolute bottom-0 right-[-24%] h-[55%] opacity-20 sm:right-[-10%] lg:left-[68%] lg:right-auto lg:h-[86%] lg:-translate-x-1/2 lg:opacity-75">
          <img
            src="/justicee.png"
            alt=""
            aria-hidden="true"
            className="h-full w-auto object-contain object-bottom drop-shadow-[0_25px_35px_rgba(83,58,24,0.18)]"
          />
        </div>
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="max-w-3xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-brand-gold shadow-sm">
              <ShieldCheck className="h-3.5 w-3.5" /> AI-assisted review · Human-controlled judgment
            </div>
            <h1 className="font-serif text-5xl font-medium leading-[1.03] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
              Know where your legal writing deserves a <span className="italic text-brand-gold">closer look.</span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg font-light leading-8 text-stone-600">
              SoundCite helps legal professionals, judicial clerks, and law students identify potential weaknesses before filing or publication. Every Review Candidate is transparent, traceable, and grounded in the cited authority.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <button onClick={() => navigate('/review')} className="btn-primary px-7 py-3.5">
                Start document review <ArrowRight className="h-4 w-4" />
              </button>
              <a href="#how-it-works" className="inline-flex items-center justify-center rounded-full border border-stone-300 bg-white px-7 py-3.5 text-sm font-semibold text-stone-700 hover:border-brand-gold hover:text-brand-gold">
                See how it works
              </a>
            </div>
            <p className="mt-5 text-xs text-stone-400">Nothing is automatically changed. SoundCite suggests where a human reviewer may want to look first.</p>
          </div>

          <div className="relative mx-auto w-full max-w-lg pt-6">
            <div className="absolute -inset-10 rounded-full bg-brand-gold/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white/95 p-6 shadow-2xl shadow-stone-300/40 backdrop-blur">
              <div className="mb-5 flex items-center justify-between border-b border-stone-100 pb-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-gold">Cite.ly engine</p>
                  <p className="mt-1 font-serif text-lg font-semibold">Review Candidate #14</p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">91% confidence</span>
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-400">Parenthetical Accuracy</p>
              <p className="mt-3 leading-6 text-stone-700">This parenthetical may describe the cited case more broadly than the opinion itself.</p>
              <div className="mt-5 rounded-2xl bg-[#f7f3ec] p-4">
                <BookOpen className="mb-2 h-4 w-4 text-brand-gold" />
                <p className="font-serif text-sm leading-6 text-stone-700">“The exception applies only where officers have probable cause to search an automobile…”</p>
                <p className="mt-3 text-xs font-semibold text-stone-500">Opinion · Page 18</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Accept', 'Dismiss', 'Add note', 'Team review'].map((action) => (
                  <span key={action} className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-500">{action}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="bg-white px-6 py-28">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">A review workflow, not an automated verdict</p>
            <h2 className="mt-4 font-serif text-4xl font-medium tracking-tight sm:text-5xl">From document to evidence-backed attention list.</h2>
            <p className="mt-5 text-lg font-light leading-8 text-stone-500">SoundCite is designed around the question lawyers actually need answered: “Where should I look first?”</p>
          </div>
          <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ number, icon: Icon, title, text }) => (
              <article key={number} className="rounded-3xl border border-stone-200 bg-[#fcfbf9] p-6">
                <div className="flex items-center justify-between">
                  <Icon className="h-5 w-5 text-brand-gold" />
                  <span className="font-serif text-2xl text-stone-300">{number}</span>
                </div>
                <h3 className="mt-8 font-serif text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm font-light leading-6 text-stone-500">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="overflow-hidden bg-[#171714] px-6 py-28 text-white">
        <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold">SoundCite + Cite.ly</p>
            <h2 className="mt-4 font-serif text-4xl font-medium leading-tight sm:text-5xl">The product lawyers use. The evidence engine underneath.</h2>
            <p className="mt-6 max-w-xl text-lg font-light leading-8 text-stone-400">
              SoundCite is the review workspace. Cite.ly is the engine that extracts legal structure, retrieves supporting authorities, and prepares traceable candidates for human review.
            </p>
          </div>
          <div className="grid gap-3">
            {[
              'Potential citation and argument support questions',
              'Parenthetical and quotation verification',
              'Possible overstatement or mischaracterization',
              'Missing authority and logical gaps',
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-stone-300">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-gold/15"><Check className="h-3.5 w-3.5 text-brand-gold" /></span>
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-28 text-center">
        <div className="mx-auto max-w-3xl">
          <p className="font-serif text-3xl leading-snug text-stone-700 sm:text-4xl">“SoundCite does not determine whether legal writing is correct. It shows which portions may warrant closer human review—and why.”</p>
          <button onClick={() => navigate('/review')} className="btn-primary mt-10 px-8 py-4">Review a document <ArrowRight className="h-4 w-4" /></button>
        </div>
      </section>
    </div>
  );
};

export default Home;
