import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Gavel } from 'lucide-react';

// --- Hero Section ---
// Signature idea: the hero visual IS the product's output — a page of a
// brief with a fabricated citation struck through & stamped by the
// deterministic gate, and a real-but-weak citation highlighted with a
// margin note from the LLM support-check layer.

const HeroSection: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();

  const dur = (n: number) => (reduceMotion ? 0 : n);

  const fadeUp = {
    hidden: { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0 },
  };

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.12 } },
  };

  return (
    <section className="relative min-h-screen w-full snap-start bg-[#F3EEE3] text-[#1C1815] flex flex-col overflow-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,380;9..144,500;9..144,600&family=Caveat:wght@500;600&display=swap');
      `}</style>

      {/* faint ruled-paper texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(to bottom, #1C1815 0px, #1C1815 1px, transparent 1px, transparent 34px)',
        }}
      />

      {/* rotated spine text, like a running header on a printed brief */}
      <div
        aria-hidden
        className="hidden lg:block absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-medium tracking-[0.3em] text-[#1C1815]/25 uppercase"
        style={{ writingMode: 'vertical-rl', transform: 'translateY(-50%) rotate(180deg)' }}
      >
        SoundCite — review before you file
      </div>

      {/* --- Static, non-floating nav --- */}
      <nav className="relative z-20 w-full border-b border-black/10">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Gavel className="w-[18px] h-[18px] text-[#1C1815]/70" strokeWidth={1.75} />
            <span className="font-[Fraunces] text-xl tracking-tight">SoundCite</span>
            <span className="hidden sm:inline text-[10px] font-medium tracking-widest text-[#1C1815]/35 font-mono ml-2 mt-0.5">
              No. 26-CV-0119
            </span>
          </div>
          <div className="hidden md:flex items-center gap-9 text-sm text-[#1C1815]/60">
            <a href="#what-we-do" className="hover:text-[#1C1815] transition-colors focus-visible:outline-2 focus-visible:outline-[#1C1815] rounded-sm">Product</a>
            <a href="#faq" className="hover:text-[#1C1815] transition-colors focus-visible:outline-2 focus-visible:outline-[#1C1815] rounded-sm">FAQ</a>
            <a href="#contact" className="hover:text-[#1C1815] transition-colors focus-visible:outline-2 focus-visible:outline-[#1C1815] rounded-sm">Contact</a>
          </div>
          <button
            onClick={() => navigate('/review')}
            className="px-5 py-2.5 rounded-sm bg-[#1C1815] text-[#F3EEE3] text-sm font-medium hover:bg-black transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1815]"
          >
            Upload a Brief
          </button>
        </div>
      </nav>

      {/* --- Content --- */}
      <div className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-6 grid lg:grid-cols-[1.05fr_1fr] gap-16 items-center py-14 lg:py-0">
        {/* Left: copy */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible">
          <motion.p
            variants={fadeUp}
            transition={{ duration: dur(0.5) }}
            className="font-mono text-[11px] uppercase tracking-[0.25em] text-[#1C1815]/45 mb-7"
          >
            QA review — not autopilot
          </motion.p>

          <motion.h1
            variants={fadeUp}
            transition={{ duration: dur(0.7) }}
            className="font-[Fraunces] font-normal text-[2.75rem] sm:text-6xl md:text-[4.25rem] leading-[1.04] tracking-tight mb-7"
          >
            Every citation,
            <br />
            checked twice.
          </motion.h1>

          <motion.p
            variants={fadeUp}
            transition={{ duration: dur(0.6) }}
            className="max-w-md text-lg text-[#1C1815]/60 leading-relaxed mb-3"
          >
            One engine confirms the case exists. Another checks whether it
            actually says what your brief claims. Nothing gets rewritten —
            every flag comes with the quote, so you can see for yourself.
          </motion.p>

          <motion.p
            variants={fadeUp}
            transition={{ duration: dur(0.6) }}
            className="text-sm text-[#8B8378] leading-relaxed mb-10 max-w-md"
          >
            ¹ Existence & formatting checked deterministically against
            CourtListener. Support checked by an LLM reading the full opinion.
          </motion.p>

          <motion.div variants={fadeUp} transition={{ duration: dur(0.6) }} className="flex items-center gap-8">
            <button
              onClick={() => navigate('/review')}
              className="px-7 py-3.5 rounded-sm bg-[#1C1815] text-[#F3EEE3] font-medium hover:bg-black transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C1815]"
            >
              Upload a Brief
            </button>
            <button
              onClick={() => document.getElementById('what-we-do')?.scrollIntoView({ behavior: 'smooth' })}
              className="group inline-flex items-center gap-1.5 text-[#1C1815] font-medium underline decoration-[#1C1815]/30 underline-offset-4 hover:decoration-[#1C1815] transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1C1815] rounded-sm"
            >
              See how the gate works
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </motion.div>
        </motion.div>

        {/* Right: the marked-up brief */}
        <motion.div
          initial={{ opacity: 0, y: 30, rotate: 0 }}
          animate={{ opacity: 1, y: 0, rotate: -1.25 }}
          transition={{ duration: dur(0.8), delay: dur(0.25), ease: 'easeOut' }}
          className="relative mx-auto w-full max-w-[420px]"
        >
          <div className="relative bg-[#FBF9F3] border border-black/10 shadow-2xl shadow-black/10 px-8 py-9">
            <p className="font-mono text-[10px] tracking-widest text-[#1C1815]/40 uppercase mb-1">
              In the matter of —
            </p>
            <p className="font-mono text-[11px] tracking-widest text-[#1C1815]/70 uppercase mb-5">
              Motion to Dismiss (excerpt)
            </p>
            <div className="h-px bg-black/10 mb-5" />

            <p className="text-[15px] leading-[1.9] text-[#1C1815]/85 text-justify">
              Plaintiff's claim fails as a matter of law.{' '}
              <span className="relative inline-block whitespace-nowrap">
                <span className="relative z-10 line-through decoration-[#A13D2E] decoration-2">
                  See 556 U.S. 662.
                </span>
                <motion.span
                  aria-hidden
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: dur(0.4), delay: dur(1.1), type: 'spring', stiffness: 260, damping: 14 }}
                  className="absolute -inset-x-1.5 -inset-y-1 border-2 border-[#A13D2E]/70 rounded-[60%_40%_55%_45%/45%_55%_40%_60%] -rotate-2"
                />
              </span>{' '}
              The right to relief here is well established;{' '}
              <span className="bg-[#D9A441]/35 px-0.5 box-decoration-clone">
                see 410 U.S. 113
              </span>
              , and courts have consistently declined to extend liability
              absent a showing of direct causation.
            </p>

            {/* stamp */}
            <motion.div
              initial={{ opacity: 0, scale: 1.3, rotate: 0 }}
              animate={{ opacity: 1, scale: 1, rotate: -9 }}
              transition={{ duration: dur(0.35), delay: dur(1.15), type: 'spring', stiffness: 220, damping: 12 }}
              className="absolute -right-4 top-16 sm:-right-8 border-2 border-[#A13D2E] text-[#A13D2E] px-3 py-1.5 mix-blend-multiply"
            >
              <p className="text-[11px] font-bold tracking-widest leading-none">NOT FOUND</p>
              <p className="text-[8px] font-semibold tracking-widest leading-none mt-1">HARD GATE — COURTLISTENER</p>
            </motion.div>

            {/* margin annotation */}
            <motion.div
              initial={{ opacity: 0, y: 16, x: -8 }}
              animate={{ opacity: 1, y: 0, x: 0 }}
              transition={{ duration: dur(0.5), delay: dur(1.5) }}
              className="absolute -bottom-10 -right-6 sm:-right-12 w-52 bg-[#FBF9F3] border border-black/10 shadow-lg shadow-black/10 px-4 py-3 rotate-2"
            >
              <div className="flex items-start gap-2.5">
                <span className="shrink-0 mt-0.5 w-9 h-9 rounded-full border-2 border-[#D9A441] text-[#B8862E] flex items-center justify-center text-[11px] font-bold rotate-[-6deg]">
                  42%
                </span>
                <p className="font-[Caveat] text-[19px] leading-tight text-[#1C1815]/80 -mt-0.5">
                  wait — does this actually say that?
                </p>
              </div>
              <p className="text-[11px] italic text-[#1C1815]/55 leading-snug mt-2 mb-2">
                "...addresses standing, not the merits question this cites it for."
              </p>
              <a href="#" className="text-[10px] font-medium text-[#1C1815]/70 hover:text-[#1C1815] underline underline-offset-2">
                View source
              </a>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* scroll cue */}
      <div className="relative z-10 pb-8 flex justify-center lg:justify-start lg:pl-8">
        <a
          href="#what-we-do"
          className="text-[11px] font-mono tracking-widest uppercase text-[#1C1815]/40 hover:text-[#1C1815]/70 underline underline-offset-4 decoration-[#1C1815]/20 transition-colors"
        >
          ↓ scroll for the pipeline
        </a>
      </div>
    </section>
  );
};

export default HeroSection;