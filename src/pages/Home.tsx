import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  FileText,
  BookOpen,
  Shield,
  CheckCircle,
  ArrowRight,
  Scale,
  Zap,
  Upload,
  ArrowUpRight,
  Library
} from 'lucide-react';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [activeFeature, setActiveFeature] = useState(0);

  const heroFeatures = [
    {
      title: 'Instant Extraction',
      desc: 'Automatically pulls every cited authority from PDFs and Word docs with pinpoint accuracy.'
    },
    {
      title: 'Strict Bluebook Formatting',
      desc: 'Cross-references thousands of formatting rules to ensure every comma, abbreviation, and italicization is flawless.'
    },
    {
      title: 'Argument Context Analysis',
      desc: 'AI reads the surrounding text to verify the cited case genuinely supports your specific legal proposition.'
    },
    {
      title: 'Authority Verification',
      desc: 'Instantly checks for negative treatment, overturned holdings, or distinguished judicial rulings.'
    }
  ];

  return (
    <div className="w-full">
      {/* ================= HERO SECTION ================= */}
      <section className="relative w-full pt-32 pb-20 lg:pt-44 lg:pb-0 min-h-[90vh] flex items-center bg-[#fcfbfa] overflow-hidden">
        {/* Subtle background abstract shapes */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-brand-gold/5 rounded-full blur-[100px] pointer-events-none -translate-y-1/2 translate-x-1/3"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gray-200/40 rounded-full blur-[80px] pointer-events-none translate-y-1/3 -translate-x-1/4"></div>

        <div className="max-w-7xl mx-auto px-6 lg:px-8 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 relative z-10">
          {/* Left Column: Copy */}
          <div className="lg:col-span-6 flex flex-col justify-center pb-12 lg:pb-32">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-gold/20 bg-brand-gold/5 text-brand-gold text-[10px] font-bold uppercase tracking-widest mb-8 w-max shadow-sm">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-gold opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-brand-gold"></span>
              </span>
              Next-Gen Legal Engine
            </div>
            
            <h1 className="font-serif text-5xl lg:text-7xl leading-[1.05] font-medium text-brand-dark tracking-tight">
              Perfecting <br />
              citations <br />
              <span className="text-brand-gold italic">with AI.</span>
            </h1>
            
            <p className="mt-8 text-gray-500 text-lg leading-relaxed max-w-lg font-light">
              Upload your legal document and let SoundCite instantly extract, verify, and analyze every citation against Bluebook standards. Write with absolute confidence.
            </p>

            <div className="mt-12 flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              <button 
                onClick={() => navigate('/review')}
                className="w-full sm:w-auto btn-primary px-8 py-4 text-sm tracking-wide"
              >
                Start Free Review
              </button>
              <button className="w-full sm:w-auto flex items-center justify-center gap-2 text-sm font-semibold text-gray-500 hover:text-brand-dark transition-colors group px-8 py-4">
                Watch Demo
                <Play className="h-4 w-4 fill-current group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          {/* Right Column: Interactive Features */}
          <div className="lg:col-span-4 lg:col-start-9 flex flex-col justify-center pb-12 lg:pb-32 pt-8 lg:pt-0">
            <div className="flex gap-4 mb-12">
              {[FileText, CheckCircle, BookOpen, Shield].map((Icon, idx) => (
                <div key={idx} className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-gray-100">
                  <Icon className="h-4 w-4 text-brand-gold" strokeWidth={2} />
                </div>
              ))}
            </div>

            <div className="space-y-2">
              {heroFeatures.map((feature, idx) => {
                const isActive = activeFeature === idx;
                return (
                  <div 
                    key={idx}
                    onClick={() => setActiveFeature(idx)}
                    className={`cursor-pointer rounded-2xl p-5 transition-all duration-300 border ${
                      isActive 
                        ? 'bg-white border-brand-gold/20 shadow-[0_8px_30px_rgb(0,0,0,0.04)]' 
                        : 'bg-transparent border-transparent hover:bg-black/5'
                    }`}
                  >
                    <div className={`flex items-center gap-3 font-semibold text-sm transition-colors duration-300 ${
                      isActive ? 'text-brand-dark' : 'text-gray-400'
                    }`}>
                      <ArrowRight className={`h-4 w-4 transition-transform duration-500 ease-in-out ${
                        isActive ? 'text-brand-gold -rotate-45' : 'text-gray-300'
                      }`} />
                      <span>{feature.title}</span>
                    </div>
                    
                    <div className={`overflow-hidden transition-all duration-500 ease-in-out ${
                      isActive ? 'max-h-24 opacity-100 mt-3' : 'max-h-0 opacity-0'
                    }`}>
                      <p className="text-xs text-gray-500 pl-7 leading-relaxed font-light">
                        {feature.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Center Image: Abstract Lady Justice representation */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 lg:-translate-x-[45%] h-[60%] lg:h-[85%] w-[80%] lg:w-[50%] max-w-[800px] z-0 pointer-events-none flex justify-center items-end opacity-20 lg:opacity-[0.85] mix-blend-multiply">
          <img 
            src="/justicee.png" 
            alt="Lady Justice Statue" 
            className="h-full w-auto object-contain object-bottom filter contrast-125"
          />
        </div>
      </section>

      {/* ================= LOGO CLOUD ================= */}
      <section className="border-y border-gray-100 bg-white py-12 relative z-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 flex flex-col items-center">
          <span className="font-sans text-[10px] uppercase font-bold tracking-[0.2em] text-gray-400 mb-8">Trusted by modern legal teams</span>
          <div className="flex flex-wrap items-center justify-center gap-10 md:gap-20 opacity-40 grayscale hover:grayscale-0 transition-all duration-700">
            <span className="font-serif text-xl font-bold">LexVerify</span>
            <span className="font-sans text-xl font-black tracking-tighter">CourtSync</span>
            <span className="font-serif text-xl font-semibold italic">Amicus AI</span>
            <span className="font-sans text-xl font-bold tracking-widest">JURIS</span>
            <span className="font-serif text-xl font-medium tracking-tight">DocketPro</span>
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS (Timeline Style) ================= */}
      <section className="py-32 bg-white">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-20">
            <h2 className="font-serif text-4xl lg:text-5xl font-medium text-brand-dark mb-6 tracking-tight">Flawless citations, <br/><span className="text-gray-400 italic">in seconds.</span></h2>
            <p className="text-gray-500 text-lg font-light leading-relaxed">SoundCite streamlines your editorial process, replacing hours of manual verification with precise, AI-driven analysis. Designed for the rigor of appellate work.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12 relative">
            {/* Connecting line for desktop */}
            <div className="absolute top-[28px] left-8 w-[calc(100%-4rem)] h-[1px] bg-gray-100 hidden md:block"></div>
            
            {[
              {
                step: "01",
                icon: Upload,
                title: "Secure Upload",
                desc: "Drop your brief or memo in PDF or DOCX format. Our system securely parses the text while maintaining strict confidentiality."
              },
              {
                step: "02",
                icon: Zap,
                title: "AI Extraction",
                desc: "SoundCite identifies every case, statute, and rule, instantly checking them against comprehensive Bluebook formatting rules."
              },
              {
                step: "03",
                icon: Scale,
                title: "Context Analysis",
                desc: "We retrieve the cited authorities and flag instances where the cited case may not fully support your specific argument."
              }
            ].map((item, i) => (
              <div key={i} className="relative z-10 group">
                <div className="w-14 h-14 rounded-full bg-white border border-gray-200 flex items-center justify-center mb-8 shadow-sm group-hover:border-brand-gold group-hover:shadow-brand-gold/10 transition-all duration-300">
                  <span className="absolute -top-3 -left-2 text-[60px] font-serif font-bold text-gray-50 -z-10 group-hover:text-brand-gold/5 transition-colors">{item.step}</span>
                  <item.icon className="h-5 w-5 text-brand-dark group-hover:text-brand-gold transition-colors" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-brand-dark mb-4">{item.title}</h3>
                <p className="text-gray-500 font-light leading-relaxed text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= DARK FEATURE SECTION (Glassmorphism) ================= */}
      <section className="py-32 bg-[#0a0a0a] text-white relative overflow-hidden">
        {/* Abstract structural elements */}
        <div className="absolute top-0 left-1/4 w-[1px] h-full bg-white/5"></div>
        <div className="absolute top-0 right-1/4 w-[1px] h-full bg-white/5"></div>
        <div className="absolute top-1/2 left-0 w-full h-[1px] bg-white/5"></div>
        
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-brand-gold/10 rounded-full blur-[150px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10 grid lg:grid-cols-2 gap-20 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/5 text-gray-300 text-[10px] font-bold uppercase tracking-widest mb-8">
              Contextual Intelligence
            </div>
            <h2 className="font-serif text-4xl lg:text-5xl font-medium mb-6 leading-[1.1] tracking-tight">
              Beyond formatting. <br />
              <span className="text-brand-gold italic">We verify context.</span>
            </h2>
            <p className="text-gray-400 text-lg mb-10 font-light leading-relaxed">
              Missing a parenthesis is a typo. Misrepresenting a holding is malpractice. SoundCite doesn't just check your rules—it reads the cited cases to ensure they actually support your proposition.
            </p>
            
            <ul className="space-y-6">
              {[
                "Flags overturned or distinguished cases",
                "Suggests pinpoint (pin) citations based on context",
                "Verifies quotation accuracy against original text"
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-4 text-gray-300">
                  <div className="w-6 h-6 rounded-full bg-brand-gold/10 flex items-center justify-center shrink-0 mt-0.5 border border-brand-gold/20">
                    <CheckCircle className="h-3 w-3 text-brand-gold" />
                  </div>
                  <span className="font-light">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Elevated Mock UI Dashboard */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-tr from-brand-gold/20 to-transparent blur-3xl opacity-30"></div>
            <div className="bg-[#141414]/80 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-2xl relative overflow-hidden ring-1 ring-white/5">
              {/* Window Controls */}
              <div className="flex gap-2 mb-6 border-b border-white/5 pb-4">
                <div className="w-2.5 h-2.5 rounded-full bg-white/20"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-white/20"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-white/20"></div>
              </div>
              
              <div className="space-y-4">
                {/* Mock Card 1 - Issue */}
                <div className="bg-white/[0.03] rounded-2xl p-5 border border-white/5 hover:border-brand-gold/30 transition-colors group">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-serif text-lg font-medium text-white group-hover:text-brand-gold transition-colors">Brown v. Bd. of Educ., 347 U.S. 483</h4>
                    <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-full uppercase tracking-wider font-bold border border-amber-500/20">Review</span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs text-gray-500 font-mono flex gap-2">
                      <span className="text-gray-600">Extracted:</span> 
                      Brown v. Board of Educ., 347 U.S. 483
                    </p>
                    <p className="text-xs text-gray-300 font-light flex gap-2 items-center">
                      <ArrowUpRight className="h-3 w-3 text-brand-gold" />
                      Abbreviate "Board" to "Bd." per Bluebook Rule 16.4.
                    </p>
                  </div>
                </div>

                {/* Mock Card 2 - Verified */}
                <div className="bg-white/[0.03] rounded-2xl p-5 border border-white/5">
                  <div className="flex justify-between items-start mb-3">
                    <h4 className="font-serif text-lg font-medium text-white">Roe v. Wade, 410 U.S. 113 (1973)</h4>
                    <span className="text-[10px] bg-green-500/10 text-green-400 px-2.5 py-1 rounded-full uppercase tracking-wider font-bold border border-green-500/20">Verified</span>
                  </div>
                  <p className="text-xs text-gray-400 font-light flex gap-2 items-center">
                    <CheckCircle className="h-3 w-3 text-green-500" />
                    Context match: 92% confidence. Text perfectly aligns with proposition.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= MINIMAL CTA ================= */}
      <section className="py-32 bg-[#fcfbfa] border-t border-gray-100">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <div className="w-20 h-20 mx-auto bg-brand-light rounded-full flex items-center justify-center mb-8 border border-[#e8dcc7]">
            <Library className="h-8 w-8 text-brand-gold" strokeWidth={1.5} />
          </div>
          <h2 className="font-serif text-4xl lg:text-5xl font-medium text-brand-dark mb-6 tracking-tight">Elevate your legal writing.</h2>
          <p className="text-gray-500 text-lg mb-10 max-w-2xl mx-auto font-light leading-relaxed">
            Join thousands of law students, clerks, and attorneys who use SoundCite to ensure their arguments are built on flawless foundations.
          </p>
          <button 
            onClick={() => navigate('/review')}
            className="btn-primary text-sm px-10 py-4 shadow-[0_8px_30px_rgb(180,134,72,0.3)]"
          >
            Upload Your First Brief
          </button>
        </div>
      </section>
    </div>
  );
};

export default Home;