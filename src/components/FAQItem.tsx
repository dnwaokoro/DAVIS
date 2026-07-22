import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

const FAQItem = ({
  number,
  question,
  answer,
  isOpen,
  onToggle,
}: {
  number: number;
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}) => {
  return (
    <div className="border-b border-stone-200">
      <button
        onClick={onToggle}
        className="w-full py-6 flex items-center justify-between text-left group"
      >
        <div className="flex items-center gap-5 sm:gap-8 pr-4">
          <div className="w-8 h-8 shrink-0 rounded-full bg-[#111] text-white flex items-center justify-center text-sm font-medium">
            {number}
          </div>
          <span className="text-lg sm:text-xl font-medium text-brand-dark group-hover:text-stone-600 transition-colors">
            {question}
          </span>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.3 }}
          className="w-8 h-8 shrink-0 rounded-full bg-stone-200 flex items-center justify-center text-stone-500"
        >
          <ChevronDown className="w-4 h-4" />
        </motion.div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="overflow-hidden"
          >
            <p className="pb-8 pl-[3.25rem] sm:pl-[4.5rem] text-stone-500 text-lg leading-relaxed">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FAQItem;