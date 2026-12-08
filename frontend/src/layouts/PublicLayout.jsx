import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Preloader from '../components/Preloader';
import { useSiteData } from '../hooks/usePublicData';
import { useLanguage } from '../context/LanguageContext';
import { prefersReducedMotion } from '../animations/gsapSetup';

export default function PublicLayout() {
  const { data: siteData } = useSiteData();
  const { pathname } = useLocation();
  const { t } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true
    });
    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const settings = siteData?.settings;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1D1D1F]">
      <Preloader logoUrl={settings?.logoUrl} />
      <Navbar logoUrl={settings?.logoUrl} />

      <main className="flex-1">
        <Outlet context={{ siteData }} />
      </main>

      <Footer settings={settings} />

      {/* Mobile Sticky Booking CTA */}
      {pathname !== '/book' && (
        <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden px-4 pb-safe pointer-events-none">
          <Link
            to="/book"
            className="pointer-events-auto flex items-center justify-center w-full rounded-full bg-[#0071E3]/95 backdrop-blur-md text-white font-medium text-sm py-3.5 shadow-ios-lg active:scale-[0.99] transition"
          >
            {t('nav.bookStay')}
          </Link>
        </div>
      )}
    </div>
  );
}
