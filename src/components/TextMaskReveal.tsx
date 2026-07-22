import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const TextMaskReveal = ({ text, highlightWords }: { text: string, highlightWords: string[] }) => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  
  const sentences = text.split('. ').filter(s => s.trim().length > 0);
  
  return (
    <div ref={ref} className="text-2xl md:text-4xl font-light leading-snug md:leading-normal text-stone-500 max-w-4xl">
      {sentences.map((sentence, sentenceIdx) => {
        const words = sentence.split(' ');
        
        return (
          <span key={sentenceIdx} className="block mb-4">
            {words.map((word, wordIdx) => {
              const cleanWord = word.toLowerCase().replace(/[^a-zA-Z0-9-]/g, '');
              
              const isHighlighted = highlightWords.some(highlight => {
                const cleanHighlight = highlight.toLowerCase().replace(/[^a-zA-Z0-9- ]/g, '');
                return cleanHighlight.includes(cleanWord) && cleanWord.length > 2;
              });
              
              return (
                <span key={wordIdx}>
                  {isHighlighted ? (
                    <motion.span
                      initial={{ color: '#a8a8a8' }}
                      animate={isInView ? { color: '#ffffff' } : { color: '#a8a8a8' }}
                      transition={{
                        duration: 1.2,
                        delay: 0.3 + (wordIdx * 0.03),
                        ease: "easeOut"
                      }}
                      className="font-medium"
                    >
                      {word}
                    </motion.span>
                  ) : (
                    <span className="text-stone-400">{word}</span>
                  )}
                  {wordIdx < words.length - 1 && <span> </span>}
                </span>
              );
            })}
            .
          </span>
        );
      })}
    </div>
  );
};

export default TextMaskReveal;