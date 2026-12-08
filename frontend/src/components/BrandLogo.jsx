import { useLanguage } from '../context/LanguageContext';

export default function BrandLogo({ logoUrl, light = false, compact = false }) {
  const { t } = useLanguage();

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={t('brand.name')}
          className="h-8 w-8 rounded-lg object-contain"
        />
      ) : (
        <div
          className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors ${
            light ? 'bg-white/10 text-[#F5F5F7]' : 'bg-[#1D1D1F] text-white'
          }`}
        >
          <svg
            viewBox="0 0 36 36"
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <path d="M6 28V16a12 12 0 0 1 24 0v12" strokeLinecap="round" />
            <path d="M12 28V17a6 6 0 0 1 12 0v11" strokeLinecap="round" />
            <path d="M4 28h28" strokeLinecap="round" />
          </svg>
        </div>
      )}

      {!compact && (
        <span
          className={`text-sm font-semibold tracking-tight ${
            light ? 'text-white' : 'text-[#1D1D1F]'
          }`}
        >
          {t('brand.name')}
        </span>
      )}
    </div>
  );
}
