import { useEffect, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';

interface HeaderProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

const navItems = [
  { name: 'Home', id: 'home' },
  { name: 'Services', id: 'services' },
  { name: 'For Businesses', id: 'businesses' },
  { name: 'Become a Provider', id: 'provider' },
  { name: 'Pricing', id: 'pricing' },
  { name: 'About', id: 'about' },
  { name: 'Become an Agent', id: 'agent-info' },
];

export default function Header({ currentPage, onNavigate }: HeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const nav = (id: string) => {
    onNavigate(id);
    setIsMenuOpen(false);
  };

  useEffect(() => {
    if (!isMenuOpen) return;

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };

    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isMenuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-primary-900/10 bg-white/95 shadow-[0_8px_28px_rgba(15,61,44,0.07)] backdrop-blur-xl">
      <div className="hidden border-b border-primary-900/5 bg-primary-900/[0.035] sm:block">
        <div className="container mx-auto flex h-8 items-center justify-between px-4 text-[11px] font-medium tracking-wide text-neutral-600 xl:px-6">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-secondary-500" />
            Proudly serving Northern Nigeria
          </span>
          <span className="text-primary-700">Trusted help for home and business</span>
        </div>
      </div>

      <div className="container mx-auto px-4 xl:px-6">
        <div className="flex h-[4.5rem] items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => nav('home')}
            aria-label="Danhausa Services home"
            className="group flex min-w-0 shrink-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-offset-4"
          >
            <img src="/image.png" alt="" className="h-11 w-11 shrink-0 object-contain transition group-hover:scale-[1.03]" />
            <span className="hidden leading-none sm:block">
              <span className="block text-[17px] font-extrabold tracking-tight text-primary-900">
                Danhausa <span className="text-secondary-600">Home</span>
              </span>
              <span className="mt-1.5 block text-[10px] font-bold uppercase tracking-[0.19em] text-neutral-500">
                Trusted Services
              </span>
            </span>
          </button>

          <nav aria-label="Main navigation" className="hidden items-center gap-0.5 xl:flex">
            {navItems.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => nav(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative whitespace-nowrap rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                    active
                      ? 'bg-primary-50 text-primary-800'
                      : 'text-neutral-600 hover:bg-neutral-50 hover:text-primary-700'
                  }`}
                >
                  {item.name}
                  {active && <span className="absolute inset-x-3 -bottom-[1.05rem] h-0.5 rounded-full bg-secondary-500" />}
                </button>
              );
            })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 xl:flex">
            <button
              type="button"
              onClick={() => nav('contact')}
              className="rounded-xl px-3 py-2.5 text-[13px] font-semibold text-neutral-600 transition hover:bg-neutral-50 hover:text-primary-700"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => nav('customer-login')}
              className="rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-[13px] font-bold text-primary-800 transition hover:border-primary-300 hover:bg-primary-50"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => nav('customer-register')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-primary px-4 py-2.5 text-[13px] font-bold text-white shadow-md shadow-primary-900/15 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary-900/20"
            >
              Book a service <ArrowRight size={15} />
            </button>
          </div>

          <button
            type="button"
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition xl:hidden ${
              isMenuOpen
                ? 'border-primary-200 bg-primary-50 text-primary-800'
                : 'border-neutral-200 bg-white text-neutral-700 hover:border-primary-200 hover:bg-primary-50 hover:text-primary-800'
            }`}
            onClick={() => setIsMenuOpen((open) => !open)}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMenuOpen}
            aria-controls="mobile-site-navigation"
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div id="mobile-site-navigation" className="border-t border-neutral-100 bg-white xl:hidden">
          <nav aria-label="Mobile navigation" className="container mx-auto px-4 pb-5 pt-3">
            <div className="grid gap-1">
              {navItems.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => nav(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-11 items-center justify-between rounded-xl px-3.5 text-left text-sm font-semibold transition ${
                      active
                        ? 'bg-primary-50 text-primary-800'
                        : 'text-neutral-700 hover:bg-neutral-50 hover:text-primary-800'
                    }`}
                  >
                    {item.name}
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-secondary-500" />}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => nav('contact')}
                className="flex min-h-11 items-center rounded-xl px-3.5 text-left text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 hover:text-primary-800"
              >
                Contact
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-neutral-100 pt-4">
              <button
                type="button"
                onClick={() => nav('customer-login')}
                className="min-h-12 rounded-xl border border-primary-200 bg-white px-3 text-sm font-bold text-primary-800 transition hover:bg-primary-50"
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => nav('customer-register')}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-primary px-3 text-sm font-bold text-white shadow-md shadow-primary-900/15"
              >
                Book a service <ArrowRight size={15} />
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
