import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type PageRoute = 'home' | 'collections' | 'gallery' | 'about' | 'contact' | 'admin';

interface NavbarProps {
  activePage: PageRoute;
  bagCount: number;
  onNavigate: (page: PageRoute) => void;
  onPrimaryCta: () => void;
}

export function Navbar({ activePage, bagCount, onNavigate, onPrimaryCta }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { id: PageRoute; label: string }[] = [
    { id: 'collections', label: 'Collections' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'about', label: 'About Us' },
    { id: 'contact', label: 'Contact' },
    { id: 'admin', label: 'Admin' },
  ];

  const handleSelect = (page: PageRoute) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-sm border-b border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Emblem & Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleSelect('home');
          }}
          className="inline-flex items-center gap-2.5 text-white hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37]"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 40 40"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M20 5L9 33H12.5L20 13.5L27.5 33H31L20 5Z"
              fill="#D4AF37"
            />
            <path
              d="M9.5 29.5C13.5 25.5 16.5 23.5 19 25.2C20.5 26.2 21.8 24.4 23.6 24.4C26 24.4 28.5 26.2 31.5 29"
              stroke="#D4AF37"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-2xl font-semibold tracking-[0.22em]">
            AURELIA
          </span>
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => {
            const isActive = activePage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleSelect(link.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4AF37] ${
                  isActive
                    ? 'text-[#D4AF37] border-[#D4AF37]'
                    : 'text-zinc-300 border-transparent hover:text-white hover:border-zinc-600'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPrimaryCta();
            }}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E2C25B] rounded transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF37]"
          >
            {bagCount > 0 ? `Order Bag (${bagCount})` : 'Shop Now'}
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded text-zinc-200 hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-800 bg-zinc-950 px-4 py-4 space-y-1.5">
          <button
            type="button"
            onClick={() => handleSelect('home')}
            className={`w-full text-left px-3 py-2.5 rounded text-sm font-medium transition-colors cursor-pointer ${
              activePage === 'home'
                ? 'bg-zinc-900 text-[#D4AF37]'
                : 'text-zinc-200 hover:bg-zinc-900'
            }`}
          >
            Home
          </button>
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleSelect(link.id)}
              className={`w-full text-left px-3 py-2.5 rounded text-sm font-medium transition-colors cursor-pointer ${
                activePage === link.id
                  ? 'bg-zinc-900 text-[#D4AF37]'
                  : 'text-zinc-200 hover:bg-zinc-900'
              }`}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onPrimaryCta();
            }}
            className="w-full mt-2 px-4 py-3 text-xs font-semibold tracking-wider text-zinc-950 bg-[#D4AF37] hover:bg-[#E2C25B] rounded transition-colors cursor-pointer"
          >
            {bagCount > 0 ? `Order Bag (${bagCount})` : 'Shop Now'}
          </button>
        </div>
      )}
    </header>
  );
}
