import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

// --- FAQ Section ---
// Smooth, measured height animations using useLayoutEffect.

const FAQSection: React.FC = () => {
  const [activeFAQ, setActiveFAQ] = useState<number | null>(null);
  const [contentHeights, setContentHeights] = useState<{ [key: number]: number }>({});
  const contentRefs = useRef<{ [key: number]: HTMLDivElement | null }>({});

  const faqs = [
    {
      question: "What types of documents can I upload to SoundCite?",
      answer: "SoundCite currently supports public, synthetic, or adequately redacted briefs and memoranda in PDF, DOCX, or TXT formats. Because this is an MVP research prototype, please do not upload active or confidential client files."
    },
    {
      question: "How does the deterministic gate prevent hallucinations?",
      answer: "Before any AI analysis occurs, Cite.ly extracts your citations and cross-references them directly against the CourtListener database. If a case doesn't exist or the volume/reporter is entirely invalid, it fails the hard gate instantly."
    },
    {
      question: "Will SoundCite rewrite my document or grade my argument?",
      answer: "No. SoundCite is strictly an evidence-backed review workspace. It surfaces transparent Review Candidates for human attention but never makes automated changes to your text or declares a legal argument definitively 'wrong.'"
    },
    {
      question: "What happens if a citation has weak support?",
      answer: "Our LLM layer compares the actual text of the cited opinion to the specific sentence you attached it to. If the support is weak or misleading, we flag it with a confidence score, an explanation, and the exact source quote so you can verify it."
    }
  ];

  // Measure content heights on mount
  useEffect(() => {
    const heights: { [key: number]: number } = {};
    Object.keys(contentRefs.current).forEach((key) => {
      const index = parseInt(key);
      const el = contentRefs.current[index];
      if (el) {
        heights[index] = el.scrollHeight;
      }
    });
    setContentHeights(heights);
  }, []);

  return (
    <section 
      id="faq" 
      className="relative min-h-screen snap-start bg-[#F5F0EB] text-[#1A1A1A] overflow-hidden flex items-center py-16"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#F5F0EB] via-[#EDE8DF] to-[#F5F0EB]" />
      
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`,
        }}
      />

      <div
        aria-hidden
        className="absolute -left-8 bottom-1/4 font-[Fraunces] font-light text-[10rem] leading-none text-[#1A1A1A]/[0.03] pointer-events-none select-none tracking-[-0.05em]"
      >
        Q&A
      </div>

      <div
        aria-hidden
        className="absolute right-8 top-1/4 font-mono text-[9px] tracking-[0.3em] text-[#1A1A1A]/10 uppercase"
        style={{ writingMode: 'vertical-rl' }}
      >
        SoundCite — FAQ
      </div>

      <div
        aria-hidden
        className="absolute bottom-1/4 left-8 w-px h-24 bg-[#1A1A1A]/5"
      />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-8 lg:px-16">
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <div className="flex items-center gap-4 mb-4">
            <span className="text-[10px] font-mono font-bold tracking-[0.25em] text-[#1A1A1A]/30 uppercase">
              FAQ
            </span>
            <span className="h-px w-12 bg-[#1A1A1A]/10" />
          </div>
          
          <h2 className="font-[Fraunces] font-light text-3xl sm:text-4xl md:text-[2.8rem] leading-[1.05] tracking-tight">
            Common questions
            <br />
            <span className="font-medium">answered in plain language.</span>
          </h2>
          
          <p className="mt-3 text-base text-[#1A1A1A]/40 max-w-lg font-light leading-relaxed">
            Everything you need to know about how SoundCite works.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-50px" }}
          className="space-y-1"
        >
          {faqs.map((faq, index) => {
            const isOpen = activeFAQ === index;
            const height = contentHeights[index] || 0;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                className="group"
              >
                <button
                  onClick={() => setActiveFAQ(isOpen ? null : index)}
                  className="w-full text-left py-5 px-6 border border-transparent hover:border-[#1A1A1A]/10 transition-all duration-300"
                >
                  <div className="flex items-start justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <span className="font-[Fraunces] text-sm font-light text-[#1A1A1A]/20 group-hover:text-[#1A1A1A]/40 transition-colors shrink-0 mt-0.5">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      
                      <span className={`text-base font-[Fraunces] transition-colors ${
                        isOpen 
                          ? 'text-[#1A1A1A] font-medium' 
                          : 'text-[#1A1A1A]/60 group-hover:text-[#1A1A1A]/80'
                      }`}>
                        {faq.question}
                      </span>
                    </div>
                    
                    <motion.div
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.4, ease: [0.25, 0.1, 0.25, 1] }}
                      className="shrink-0 mt-1"
                    >
                      <ChevronDown className={`w-4 h-4 transition-colors ${
                        isOpen 
                          ? 'text-[#C9A96E]' 
                          : 'text-[#1A1A1A]/20 group-hover:text-[#1A1A1A]/40'
                      }`} />
                    </motion.div>
                  </div>
                </button>

                {/* Answer with measured height */}
                <AnimatePresence mode="wait">
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ 
                        height: height || 'auto', 
                        opacity: 1 
                      }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ 
                        duration: 0.4, 
                        ease: [0.25, 0.1, 0.25, 1],
                        opacity: { duration: 0.3 }
                      }}
                      className="overflow-hidden"
                    >
                      <div 
                        ref={(el) => {
                          if (el) {
                            contentRefs.current[index] = el;
                            // Update height if it changed
                            if (contentHeights[index] !== el.scrollHeight) {
                              setContentHeights(prev => ({
                                ...prev,
                                [index]: el.scrollHeight
                              }));
                            }
                          }
                        }}
                        className="px-6 pb-6 pl-[4.5rem]"
                      >
                        <div className="w-8 h-[1px] bg-[#C9A96E]/40 mb-4" />
                        <p className="text-sm text-[#1A1A1A]/50 leading-relaxed max-w-2xl">
                          {faq.answer}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="h-px bg-[#1A1A1A]/5" />
              </motion.div>
            );
          })}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4 }}
          className="mt-12 pt-6 border-t border-[#1A1A1A]/5 flex items-center justify-between text-[10px] text-[#1A1A1A]/25 font-mono tracking-widest"
        >
          <span>SoundCite v0.1</span>
          <span className="flex items-center gap-3">
            <span>Still have questions?</span>
            <span className="h-3 w-px bg-[#1A1A1A]/10" />
            <a href="#" className="hover:text-[#1A1A1A]/50 transition-colors">Contact us</a>
          </span>
        </motion.div>
      </div>
    </section>
  );
};

export default FAQSection;