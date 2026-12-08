import { useOutletContext } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export default function PolicyPage({ policyKey }) {
  const { siteData } = useOutletContext() || {};
  const { t, pickLocalized } = useLanguage();

  const titles = {
    privacy: t('footer.privacyPolicy'),
    terms: t('footer.terms'),
    cancellation: t('footer.cancellationPolicy')
  };

  const content = siteData?.settings?.policies?.[policyKey];

  return (
    <div className="pt-28 pb-24 max-w-3xl mx-auto px-4 sm:px-6">
      <div className="ios-card p-8 sm:p-10 space-y-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B99A64]">
          {t('brand.name')}
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171A19]">
          {titles[policyKey]}
        </h1>
        <div className="text-sm sm:text-base text-[#171A19]/85 leading-relaxed whitespace-pre-line">
          {pickLocalized(content)}
        </div>
      </div>
    </div>
  );
}
