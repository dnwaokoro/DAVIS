import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Scale, Quote, FileWarning } from 'lucide-react';

// --- Features Section ---
// Signature idea: the four pipeline steps rendered as exhibit tabs in a
// case file, each carrying the same rubber-stamp language as the hero's
// marked-up brief. A docket line above ties them into one flow, since
// this genuinely is a sequence (extract -> gate -> review -> output).

const FeaturesSection: React.FC = () => {
  const navigate = useNavigate();
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const reduceMotion = useReducedMotion();
  const dur = (n: number) => (reduceMotion ? 0 : n);

  const exhibits = [
    {
      icon: ShieldCheck,
      letter: 'A',
      number: '01',
      title: 'Deterministic Gate',
      description:
        'Extracts every citation and verifies existence & formatting against CourtListener. Nothing proceeds until it passes.',
      stampTop: 'HARD GATE',
      stampSub: 'COURTLISTENER',
      color: '#A13D2E',
      rotate: -6,
    },
    {
      icon: Scale,
      letter: 'B',
      number: '02',
      title: 'Support Check',
      description:
        'Pulls the full opinion text and reads it to judge whether the case actually supports the sentence it\u2019s attached to.',
      stampTop: 'LLM REVIEW',
      stampSub: 'FULL OPINION READ',
      color: '#B8862E',
      rotate: 5,
    },
    {
      icon: Quote,
      letter: 'C',
      number: '03',
      title: 'Evidence Panel',
      description:
        'Every flag ships with a confidence score, a plain-language explanation, the supporting quote, and a source link.',
      stampTop: 'STRUCTURED',
      stampSub: 'QUOTE + SOURCE',
      color: '#1C1815',
      rotate: -4,
    },
    {
      icon: FileWarning,
      letter: 'D',
      number: '04',
      title: 'Missing Citations',
      description:
        'Flags legal claims and propositions that need authority but don\u2019t cite any \u2014 the gaps a hard gate alone would miss.',
      stampTop: 'FLAGGED',
      stampSub: 'NO AUTHORITY CITED',
      color: '#A13D2E',
      rotate: 6,
    },
  ];

  return (
    <section
      ref={ref}
      id="what-we-do"
      className="relative min-h-screen snap-start bg-[#EFE8D8] text-[#1C1815] overflow-hidden flex flex-col pt-12 pb-16 lg:pt-14 lg:pb-12"
    >
      {/* legal-pad ruling: thin horizontal rules + one red margin rule */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, #1C1815 0px, #1C1815 1px, transparent 1px, transparent 34px)',
        }}
      />
      <div
        aria-hidden
        className="hidden lg:block pointer-events-none absolute top-0 bottom-0 left-24 w-px bg-[#A13D2E]/20"
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12 flex-1 flex flex-col justify-center">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: dur(0.7) }}
          className="mb-8 lg:mb-10 max-w-2xl"
        >
          <div className="flex items-center gap-4 mb-4">
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-[#1C1815]/40 uppercase">
              Case File — Exhibits A&ndash;D
            </span>
            <span className="h-px flex-1 max-w-16 bg-[#1C1815]/15" />
          </div>

          <h2 className="font-[Fraunces] font-normal text-3xl sm:text-4xl md:text-[2.85rem] leading-[1.08] tracking-tight">
            Four exhibits.
            <br />
            <span className="font-medium">One clean record.</span>
          </h2>

          <p className="mt-3 text-base sm:text-lg text-[#1C1815]/55 leading-relaxed max-w-md">
            Each citation moves through the same file, in the same order,
            and picks up a stamp at every stage.
          </p>
        </motion.div>

        {/* Docket line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: dur(0.6), delay: dur(0.3) }}
          className="hidden md:flex items-center mb-6 px-1"
        >
          {exhibits.map((ex, i) => (
            <React.Fragment key={ex.letter}>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: `${ex.color}66` }}
                />
                <span className="font-mono text-[10px] tracking-widest text-[#1C1815]/35 uppercase">
                  Exhibit {ex.letter}
                </span>
              </div>
              {i < exhibits.length - 1 && (
                <span className="flex-1 border-t border-dashed border-[#1C1815]/15 mx-3" />
              )}
            </React.Fragment>
          ))}
        </motion.div>

        {/* Exhibit tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10 lg:gap-y-4">
          {exhibits.map((ex, i) => (
            <motion.div
              key={ex.letter}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
              transition={{ duration: dur(0.6), delay: dur(0.15 + i * 0.12), ease: [0.25, 0.1, 0.25, 1] }}
              whileHover={reduceMotion ? undefined : { rotate: 0, y: -4 }}
              style={{ rotate: ex.rotate }}
              className="group relative bg-[#FBF9F3] border border-black/10 shadow-lg shadow-black/5 px-6 pt-8 pb-7 transition-shadow hover:shadow-xl hover:shadow-black/10 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#1C1815]"
            >
              {/* washi-tape mark holding the exhibit in place */}
              <span
                aria-hidden
                className="absolute -top-2.5 left-7 w-10 h-4 rotate-[-3deg]"
                style={{ backgroundColor: `${ex.color}2A`, border: `1px solid ${ex.color}40` }}
              />

              <div className="flex items-start justify-between mb-6">
                <span className="font-mono text-[10px] tracking-widest text-[#1C1815]/35 uppercase">
                  Exhibit {ex.letter}
                </span>
                <ex.icon className="w-4 h-4 text-[#1C1815]/25" strokeWidth={1.75} />
              </div>

              <div className="font-[Fraunces] font-light text-4xl leading-none text-[#1C1815]/[0.09] mb-3">
                {ex.number}
              </div>

              <h3 className="font-[Fraunces] text-lg font-medium text-[#1C1815] mb-2.5">
                {ex.title}
              </h3>
              <p className="text-[13.5px] text-[#1C1815]/55 leading-relaxed mb-7">
                {ex.description}
              </p>

              {/* stamp */}
              <div
                className="inline-block border-2 px-2.5 py-1.5 mix-blend-multiply rotate-[-3deg]"
                style={{ borderColor: ex.color, color: ex.color }}
              >
                <p className="text-[10px] font-bold tracking-widest leading-none">
                  {ex.stampTop}
                </p>
                <p className="text-[7px] font-semibold tracking-widest leading-none mt-1">
                  {ex.stampSub}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* handwritten annotation - moved up with -mt-1 */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: dur(0.5), delay: dur(0.9) }}
          className="font-[Caveat] text-[20px] text-[#1C1815]/50 mt-6 lg:mt-4 lg:ml-1 -mb-1"
        >
          nothing skips a stamp, nothing gets rewritten
        </motion.p>

        {/* Bottom bar - moved up with -mt-1 */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: dur(0.6), delay: dur(1.0) }}
          className="mt-5 pt-6 border-t border-[#1C1815]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6"
        >
          <div className="flex items-center gap-6 text-[10px] text-[#1C1815]/35 tracking-widest">
            <span className="font-mono">TWO-ENGINE PIPELINE</span>
            <span className="h-3 w-px bg-[#1C1815]/10" />
            <span className="font-light tracking-normal">Deterministic + LLM</span>
          </div>

          <button
            onClick={() => navigate('/review')}
            className="group flex items-center gap-2 text-sm font-medium text-[#1C1815] underline decoration-[#1C1815]/30 underline-offset-4 hover:decoration-[#1C1815] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C1815] rounded-sm"
          >
            <span>Try the demo</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default FeaturesSection;