import { useOutletContext } from 'react-router-dom';
import { Car, Layers, Snowflake, Wifi } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function AboutPage() {
  const { siteData } = useOutletContext() || {};
  const { t, pickLocalized } = useLanguage();
  const settings = siteData?.settings;

  return (
    <div className="pt-20 sm:pt-28 pb-24 max-w-[1160px] mx-auto px-4 sm:px-6 space-y-12 sm:space-y-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#BF4800]">
            {t('about.eyebrow')}
          </p>
          <h1 className="text-[32px] sm:text-[48px] font-semibold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
            {pickLocalized(settings?.aboutTitle, 'Thoughtful Hospitality in Alandurai')}
          </h1>
          <p className="text-base text-[#6E6E73] leading-relaxed">
            {pickLocalized(settings?.aboutContent)}
          </p>
        </div>
        <div className="lg:col-span-6">
          <img
            src={settings?.aboutImageUrl || '/images/about-courtyard.jpg'}
            alt={t('brand.name')}
            className="w-full rounded-3xl shadow-ios-lg aspect-[4/3] object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          { icon: Layers, title: t('about.floorsTitle'), desc: t('about.floorsDesc') },
          { icon: Snowflake, title: t('facilities.ac.title'), desc: t('facilities.ac.desc') },
          { icon: Car, title: t('facilities.parking.title'), desc: t('facilities.parking.desc') },
          { icon: Wifi, title: t('facilities.wifi.title'), desc: t('facilities.wifi.desc') }
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="ios-card p-6">
              <Icon className="w-6 h-6 text-[#B99A64] mb-4" />
              <h2 className="font-serif text-lg font-semibold text-[#171A19]">{item.title}</h2>
              <p className="text-xs text-[#777B77] mt-2 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
