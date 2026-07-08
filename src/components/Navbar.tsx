import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Gavel, BookOpen, Home } from 'lucide-react';

const Navbar: React.FC = () => {
  const location = useLocation();

  const links = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/review', label: 'Citation Review', icon: Gavel },
    { to: '/knowledge', label: 'Knowledge Bank', icon: BookOpen },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-navy-600 bg-navy-900/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            {/* Inline S+C monogram */}
            <div className="relative flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-navy-700 to-navy-600">
              <span className="font-serif text-lg font-bold text-gold">C</span>
              <span className="absolute -translate-x-1/2 font-serif text-lg font-bold text-white" style={{ left: '40%' }}>S</span>
            </div>
            <div>
              <span className="font-serif text-xl font-bold text-white tracking-wide">SoundCite</span>
              <span className="ml-2 text-xs font-medium uppercase tracking-widest text-cream/60">Legal Review</span>
            </div>
          </Link>

          {/* Nav Links */}
          <div className="flex items-center gap-1">
            {links.map(({ to, label, icon: Icon }) => {
              const isActive = location.pathname === to;
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200
                    ${isActive
                      ? 'bg-gold/10 text-gold'
                      : 'text-cream/70 hover:bg-navy-700 hover:text-cream'
                    }`}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
