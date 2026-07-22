import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { Scale, PenTool, CheckCircle, ArrowRight } from 'lucide-react';

const AboutSection: React.FC = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const reduceMotion = useReducedMotion();
  const dur = (n: number) => (reduceMotion ? 0 : n);

  const clauses = [
    {
      icon: Scale,
      label: 'Verify existence',
      description: 'We check every citation against CourtListener before any analysis runs. If it doesn\u2019t exist, it stops there.',
    },
    {
      icon: PenTool,
      label: 'Read the source',
      description: 'We pull the full opinion text and read it \u2014 not just the citation \u2014 to see if it supports your claim.',
    },
    {
      icon: CheckCircle,
      label: 'Show your work',
      description: 'Every flag includes the exact quote, a confidence score, and a source link. You verify. You decide.',
    },
  ];

  const supportingStats = [
    { value: '94%', label: 'LLM support accuracy' },
    { value: '8s', label: 'Average per citation' },
  ];

  return (
    <section
      ref={ref}
      className="relative h-screen snap-start bg-[#F6F1E4] text-[#1C1815] overflow-hidden flex items-center py-6 lg:py-0"
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,380;0,9..144,500;0,9..144,600;1,9..144,400&family=Caveat:wght@500;600&display=swap');
      `}</style>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, #1C1815 0px, #1C1815 1px, transparent 1px, transparent 34px)',
        }}
      />
      <div
        aria-hidden
        className="hidden lg:block pointer-events-none absolute top-0 bottom-0 left-24 w-px bg-[#A13D2E]/15"
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12">
        <div className="grid lg:grid-cols-[1.15fr_0.65fr] gap-12 lg:gap-16 items-center">
          {/* LEFT — the statement */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: dur(0.7) }}
          >
            <div className="flex items-center gap-4 mb-4">
              <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-[#1C1815]/40 uppercase">
                Affidavit No. 001
              </span>
              <span className="h-px flex-1 max-w-16 bg-[#1C1815]/15" />
            </div>

            <p className="font-[Fraunces] italic text-[15px] text-[#1C1815]/45 mb-2">
              I, the undersigned, state as follows:
            </p>

            <h2 className="font-[Fraunces] font-normal text-[2rem] sm:text-4xl md:text-[2.5rem] leading-[1.1] tracking-tight max-w-xl">
              We built this because we&rsquo;ve read briefs with fake cases.
            </h2>

            <p className="mt-3 text-base text-[#1C1815]/55 leading-relaxed max-w-md">
              SoundCite is a second pair of eyes. It doesn&rsquo;t rewrite your work. It just shows you where to look.
            </p>

            <div className="mt-6 pt-5 border-t border-[#1C1815]/10 space-y-4">
              {clauses.map((clause, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                  transition={{ duration: dur(0.6), delay: dur(0.3 + i * 0.12) }}
                  className="flex items-start gap-4"
                >
                  <span className="font-[Fraunces] text-lg text-[#1C1815]/25 w-5 shrink-0 pt-0.5">
                    {i + 1}.
                  </span>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <clause.icon className="w-3.5 h-3.5 text-[#A13D2E]/60" strokeWidth={1.75} />
                      <span className="text-xs font-mono font-bold tracking-[0.1em] text-[#1C1815]/60 uppercase">
                        {clause.label}
                      </span>
                    </div>
                    <p className="text-sm text-[#1C1815]/50 leading-relaxed max-w-md">
                      {clause.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* RIGHT — the seal & signature */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
            transition={{ duration: dur(0.8), delay: dur(0.3) }}
            className="flex flex-col items-center lg:items-start gap-6"
          >
            {/* notary seal */}
            <div className="relative w-36 h-36 rounded-full border-2 border-dashed border-[#A13D2E]/50 flex items-center justify-center rotate-[-6deg] mix-blend-multiply">
              <div className="w-[104px] h-[104px] rounded-full border border-[#A13D2E]/40 flex flex-col items-center justify-center gap-0.5 text-center px-3">
                <p className="font-[Fraunces] text-2xl text-[#A13D2E] leading-none">100%</p>
                <p className="font-mono text-[7px] tracking-[0.15em] text-[#A13D2E]/70 uppercase mt-1 leading-tight">
                  Citations
                  <br />
                  Verified
                </p>
              </div>
            </div>

            {/* supporting stats */}
            <div className="flex gap-6 lg:pl-1">
              {supportingStats.map((stat, i) => (
                <div key={i} className="flex items-baseline gap-1.5">
                  <span className="font-[Fraunces] text-lg text-[#1C1815]/70">{stat.value}</span>
                  <span className="font-mono text-[9px] text-[#1C1815]/35 tracking-wide uppercase">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>

            {/* signature block */}
            <div className="w-full max-w-[220px] pt-4 border-t border-[#1C1815]/10 lg:pl-1">
              <p className="font-[Caveat] text-3xl text-[#1C1815]/80 leading-none">SoundCite</p>
              <div className="h-px bg-[#1C1815]/15 mt-2 mb-1.5" />
              <div className="flex items-center justify-between">
                <span className="font-mono text-[9px] tracking-widest text-[#1C1815]/35 uppercase">
                  Authorized signature
                </span>
                <span className="font-mono text-[9px] tracking-widest text-[#1C1815]/35 uppercase">
                  2026
                </span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Bottom bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: dur(0.6), delay: dur(0.9) }}
          className="mt-8 pt-4 border-t border-[#1C1815]/10 flex items-center justify-between"
        >
          <div className="flex items-center gap-6 text-[10px] text-[#1C1815]/35 tracking-widest">
            <span className="font-mono">SWORN & SUBSCRIBED</span>
            <span className="h-3 w-px bg-[#1C1815]/10" />
            <span className="font-light tracking-normal">A second pair of eyes</span>
          </div>

          <button
            onClick={() => document.getElementById('what-we-do')?.scrollIntoView({ behavior: 'smooth' })}
            className="group flex items-center gap-2 text-sm font-medium text-[#1C1815] underline decoration-[#1C1815]/30 underline-offset-4 hover:decoration-[#1C1815] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C1815] rounded-sm"
          >
            <span>Explore the pipeline</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </button>
        </motion.div>
      </div>
    </section>
  );
};

export default AboutSection;