import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Globe, Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar({ logoUrl }) {
  const { lang, toggleLang, t } = useLanguage();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const navItems = [
    { to: '/', label: t('nav.home') },
    { to: '/about', label: t('nav.about') },
    { to: '/rooms', label: t('nav.rooms') },
    { to: '/gallery', label: t('nav.gallery') },
    { to: '/contact', label: t('nav.contact') },
    { to: '/booking-status', label: t('nav.manageBooking') }
  ];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 ios-glass border-b border-[#D2D2D7]/60">
        <div className="max-w-[1024px] mx-auto px-4 sm:px-6 h-12 sm:h-[52px] flex items-center justify-between gap-4">
          <Link to="/" aria-label={t('brand.name')}>
            <BrandLogo logoUrl={logoUrl} />
          </Link>

          <nav className="hidden lg:flex items-center gap-6" aria-label="Primary Navigation">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-[12px] tracking-[-0.01em] transition-colors ${
                    isActive
                      ? 'text-[#1D1D1F] font-medium'
                      : 'text-[#1D1D1F]/75 hover:text-[#1D1D1F]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 text-[12px] text-[#1D1D1F]/80 hover:text-[#1D1D1F] px-2 py-1 rounded-full transition"
              aria-label="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-[#6E6E73]" />
              <span>{lang === 'en' ? 'தமிழ்' : 'English'}</span>
            </button>

            <Link
              to="/book"
              className="inline-flex items-center justify-center rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-[12px] font-medium px-3.5 py-1.5 transition"
            >
              {t('nav.bookStay')}
            </Link>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-[#D2D2D7] text-[#1D1D1F]"
              aria-label="Toggle Language"
            >
              {lang === 'en' ? 'தமிழ்' : 'EN'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="p-1.5 rounded-lg text-[#1D1D1F]"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 top-12 z-40 lg:hidden bg-white/95 backdrop-blur-xl border-b border-[#D2D2D7] px-6 py-5 shadow-ios-lg"
          >
            <div className="flex flex-col divide-y divide-[#D2D2D7]/60">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `py-3 text-[17px] font-semibold tracking-tight ${
                      isActive ? 'text-[#0071E3]' : 'text-[#1D1D1F]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-4">
                <Link
                  to="/book"
                  className="block text-center rounded-full bg-[#0071E3] text-white text-sm font-medium py-3"
                >
                  {t('nav.bookStay')}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
