import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { useLanguage } from '../context/LanguageContext';

export default function Footer({ settings }) {
  const { t, pickLocalized } = useLanguage();
  const contact = settings?.contact || {};
  const whatsappClean = (contact.whatsappNumber || '').replace(/\D/g, '');
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[#F5F5F7] text-[#6E6E73] border-t border-[#D2D2D7]/70 pt-12 pb-24 lg:pb-10 text-xs">
      <div className="max-w-[1024px] mx-auto px-4 sm:px-6">
        <div className="pb-8 border-b border-[#D2D2D7]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <BrandLogo logoUrl={settings?.logoUrl} />
          <p className="max-w-md text-[#6E6E73] leading-relaxed">{t('footer.description')}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 py-8 border-b border-[#D2D2D7]/70">
          <div>
            <h3 className="font-semibold text-[#1D1D1F] mb-3">{t('footer.quickLinks')}</h3>
            <ul className="space-y-2">
              <li><Link to="/" className="hover:underline hover:text-[#1D1D1F]">{t('nav.home')}</Link></li>
              <li><Link to="/about" className="hover:underline hover:text-[#1D1D1F]">{t('nav.about')}</Link></li>
              <li><Link to="/rooms" className="hover:underline hover:text-[#1D1D1F]">{t('nav.rooms')}</Link></li>
              <li><Link to="/gallery" className="hover:underline hover:text-[#1D1D1F]">{t('nav.gallery')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[#1D1D1F] mb-3">{t('nav.bookStay')}</h3>
            <ul className="space-y-2">
              <li><Link to="/book" className="hover:underline hover:text-[#1D1D1F]">{t('nav.bookStay')}</Link></li>
              <li><Link to="/booking-status" className="hover:underline hover:text-[#1D1D1F]">{t('nav.manageBooking')}</Link></li>
              <li><Link to="/contact" className="hover:underline hover:text-[#1D1D1F]">{t('nav.contact')}</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-[#1D1D1F] mb-3">{t('footer.policies')}</h3>
            <ul className="space-y-2">
              <li><Link to="/privacy-policy" className="hover:underline hover:text-[#1D1D1F]">{t('footer.privacyPolicy')}</Link></li>
              <li><Link to="/terms" className="hover:underline hover:text-[#1D1D1F]">{t('footer.terms')}</Link></li>
              <li><Link to="/cancellation-policy" className="hover:underline hover:text-[#1D1D1F]">{t('footer.cancellationPolicy')}</Link></li>
              <li><Link to="/admin/login" className="hover:underline hover:text-[#1D1D1F]">{t('nav.adminPortal')}</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-[#1D1D1F] mb-3">{t('nav.contact')}</h3>
            <p>
              {pickLocalized(
                contact.address,
                'Aadhi Aanandha Palace, Alandurai, Coimbatore, Tamil Nadu, India'
              )}
            </p>
            {contact.phone && (
              <a href={`tel:${contact.phone}`} className="block hover:underline text-[#1D1D1F]">
                {contact.phone}
              </a>
            )}
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="block hover:underline text-[#1D1D1F]">
                {contact.email}
              </a>
            )}
            {whatsappClean && (
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#248A59] font-medium hover:underline pt-1"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {t('location.whatsappDesk')}
              </a>
            )}
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#6E6E73]">
          <p>{t('footer.rights', { year })}</p>
          <p>{t('brand.developer')}</p>
        </div>
      </div>
    </footer>
  );
}
