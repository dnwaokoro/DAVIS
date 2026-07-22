import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

const StaticNavbar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  return (
    <nav className="relative z-20 w-full border-b border-black/10 bg-[#F7F4EE]">
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
          <ShieldCheck className="w-5 h-5" />
          <span className="text-lg font-medium tracking-tight">SoundCite</span>
        </div>
        <div className="hidden md:flex items-center gap-10 text-sm text-[#17140F]/70">
          <a href={isHomePage ? "#what-we-do" : "/#what-we-do"} className="hover:text-[#17140F] transition-colors">Product</a>
          <a href={isHomePage ? "#faq" : "/#faq"} className="hover:text-[#17140F] transition-colors">FAQ</a>
          <a href="#contact" className="hover:text-[#17140F] transition-colors">Contact</a>
        </div>
        <button
          onClick={() => navigate('/review')}
          className="px-5 py-2.5 rounded-full bg-[#17140F] text-[#F7F4EE] text-sm font-medium hover:bg-black transition-all duration-300"
        >
          Start Review
        </button>
      </div>
    </nav>
  );
};

export default StaticNavbar;