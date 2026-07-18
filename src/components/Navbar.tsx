import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Upload } from 'lucide-react';

const Navbar: React.FC = () => {
const location = useLocation();
const navigate = useNavigate();

const links = [
{ to: '/', label: 'Home' },
{ to: '/review', label: 'Document Review' },
{ to: '/knowledge', label: 'Knowledge Bank' },
];

return (
<div className="fixed top-4 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
<nav className="w-full max-w-6xl pointer-events-auto bg-white/70 backdrop-blur-xl border border-white/40 shadow-[0_8px_30px_rgb(0,0,0,0.06)] rounded-2xl transition-all duration-300">
<div className="px-6 h-16 flex justify-between items-center">
{/* Logo */}
<Link to="/" className="flex items-center gap-2.5 text-brand-dark group">
<div className="flex items-center justify-center w-8 h-8 rounded-lg border-[1.5px] border-brand-dark bg-brand-dark text-white group-hover:bg-brand-gold group-hover:border-brand-gold transition-colors">
<span className="font-serif font-bold text-xs">SC</span>
</div>
<span className="font-serif font-semibold tracking-wide text-xl">SoundCite</span>
</Link>

{/* Nav Links */}
      <div className="hidden md:flex items-center gap-8 text-sm font-medium">
        {links.map((link) => (
          <Link 
            key={link.to}
            to={link.to} 
            className={`transition-colors duration-200 ${
              location.pathname === link.to ? 'text-brand-gold' : 'text-gray-500 hover:text-brand-dark'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      {/* CTA Button */}
      <button 
        onClick={() => navigate('/review')}
        className="hidden md:flex items-center gap-2 bg-brand-dark text-white px-5 py-2 rounded-xl text-sm font-medium hover:bg-brand-gold transition-all duration-300 shadow-md shadow-black/10 hover:shadow-brand-gold/20"
      >
        <Upload className="h-4 w-4" />
        Review Document
      </button>
    </div>
  </nav>
</div>

);
};

export default Navbar;
