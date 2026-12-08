import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';
import { prefersReducedMotion } from '../animations/gsapSetup';

const WELCOME_DURATION_MS = 4000;

export default function Preloader() {
  const { t } = useLanguage();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !prefersReducedMotion();
  });

  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => {
      setVisible(false);
    }, WELCOME_DURATION_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden text-[#1D1D1F] px-6"
          style={{
            backgroundColor: '#EAF2FF',
            backgroundImage: [
              'radial-gradient(at 8% 12%, #2F6BFF 0px, transparent 58%)',
              'radial-gradient(at 64% 10%, #FF2D55 0px, transparent 52%)',
              'radial-gradient(at 96% 6%, #FFFFFF 0px, transparent 42%)',
              'radial-gradient(at 14% 88%, #7C4DFF 0px, transparent 58%)',
              'radial-gradient(at 45% 96%, #DFC8FF 0px, transparent 55%)',
              'radial-gradient(at 88% 85%, #C6E4FF 0px, transparent 55%)'
            ].join(', ')
          }}
          role="dialog"
          aria-label="Welcome to Aadhi Aanandha Palace"
        >
          {/* Soft luminous center diffusion for crisp typography legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.18) 48%, rgba(255, 255, 255, 0) 78%)'
            }}
          />

          {/* Skip control */}
          <button
            type="button"
            onClick={() => setVisible(false)}
            className="absolute top-5 right-5 sm:top-7 sm:right-8 z-20 rounded-full bg-[#1D1D1F]/85 hover:bg-[#1D1D1F] text-white px-4 py-1.5 text-[11px] font-medium shadow-sm transition"
          >
            Skip ›
          </button>

          <div className="relative z-10 max-w-2xl w-full text-center flex flex-col items-center">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="text-[34px] sm:text-[56px] font-semibold tracking-[-0.035em] leading-[1.06] text-[#1D1D1F]"
            >
              <span className="block text-[18px] sm:text-[24px] font-medium text-[#1D1D1F]/70 tracking-[-0.02em] mb-2">
                {t('hero.welcomePrefix')}
              </span>
              <span>{t('brand.name')}.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="text-[17px] sm:text-[22px] font-medium tracking-[-0.015em] text-[#1D1D1F]/85 mt-3.5"
            >
              “{t('brand.tagline')}”
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="text-xs sm:text-sm text-[#1D1D1F]/75 max-w-md mt-3 leading-relaxed"
            >
              {t('hero.welcomeLead')}
            </motion.p>

            {/* 4-Second Progress Bar */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="mt-8 w-52 sm:w-64 h-1 bg-[#1D1D1F]/15 rounded-full overflow-hidden"
            >
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: '100%' }}
                transition={{ duration: 3.85, ease: 'linear' }}
                className="h-full rounded-full bg-[#1D1D1F]"
              />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
