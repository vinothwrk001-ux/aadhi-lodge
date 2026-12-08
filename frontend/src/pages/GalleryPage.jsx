import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function GalleryPage() {
  const { siteData } = useOutletContext() || {};
  const { t, pickLocalized } = useLanguage();
  const [category, setCategory] = useState('all');
  const [lightbox, setLightbox] = useState(null);

  const items = siteData?.gallery || [];
  const filtered = category === 'all' ? items : items.filter((g) => g.category === category);

  const tabs = [
    { key: 'all', label: t('gallery.all') },
    { key: 'exterior', label: t('gallery.exterior') },
    { key: 'rooms', label: t('gallery.rooms') },
    { key: 'facilities', label: t('gallery.facilities') },
    { key: 'surroundings', label: t('gallery.surroundings') }
  ];

  return (
    <div className="pt-20 sm:pt-28 pb-24 max-w-[1160px] mx-auto px-4 sm:px-6">
      <div className="max-w-2xl mb-8 sm:mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#BF4800]">
          {t('gallery.eyebrow')}
        </p>
        <h1 className="text-[32px] sm:text-[48px] font-semibold tracking-[-0.03em] text-[#1D1D1F] mt-1">
          {t('gallery.title')}
        </h1>
      </div>

      <div className="flex flex-wrap gap-2 mb-10">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setCategory(tab.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium border transition ${
              category === tab.key
                ? 'bg-[#151817] text-white border-[#151817]'
                : 'bg-white text-[#777B77] border-[#E7E5DE] hover:text-[#171A19]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 space-y-5">
        {filtered.map((item) => (
          <button
            key={item._id}
            type="button"
            onClick={() => setLightbox(item)}
            className="group relative block w-full break-inside-avoid rounded-2xl overflow-hidden bg-[#F0EEE8] border border-[#E7E5DE] shadow-ios text-left"
          >
            <img
              src={item.imageUrl}
              alt={pickLocalized(item.altText || item.title)}
              loading="lazy"
              className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="p-4 bg-white">
              <p className="text-sm font-medium text-[#171A19]">{pickLocalized(item.title)}</p>
            </div>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute top-6 right-6 rounded-full bg-white/10 text-white p-2.5"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <div onClick={(e) => e.stopPropagation()} className="max-w-4xl w-full">
              <img
                src={lightbox.imageUrl}
                alt={pickLocalized(lightbox.title)}
                className="w-full max-h-[82vh] object-contain rounded-2xl"
              />
              <p className="text-center text-sm text-white/80 mt-3">{pickLocalized(lightbox.title)}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
