import { useOutletContext } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function ContactPage() {
  const { siteData } = useOutletContext() || {};
  const { t, pickLocalized } = useLanguage();
  const contact = siteData?.settings?.contact || {};
  const whatsappClean = (contact.whatsappNumber || '').replace(/\D/g, '');

  return (
    <div className="pt-20 sm:pt-28 pb-24 max-w-[1160px] mx-auto px-4 sm:px-6">
      <div className="max-w-2xl mb-8 sm:mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#BF4800]">
          {t('location.eyebrow')}
        </p>
        <h1 className="text-[32px] sm:text-[48px] font-semibold tracking-[-0.03em] text-[#1D1D1F] mt-1">
          {t('nav.contact')}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 ios-card p-7 space-y-5">
          <div className="flex items-start gap-3">
            <MapPin className="w-5 h-5 text-[#B99A64] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-wider text-[#777B77]">Address</p>
              <p className="text-sm font-medium mt-1">
                {pickLocalized(
                  contact.address,
                  'Aadhi Aanandha Palace, Alandurai, Coimbatore, Tamil Nadu, India'
                )}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="w-5 h-5 text-[#B99A64] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs uppercase tracking-wider text-[#777B77]">Phone</p>
              {contact.phone ? (
                <a href={`tel:${contact.phone}`} className="text-sm font-medium mt-1 block">
                  {contact.phone}
                </a>
              ) : (
                <p className="text-xs text-[#777B77] mt-1">{t('location.contactPending')}</p>
              )}
            </div>
          </div>

          {contact.email && (
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#B99A64] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs uppercase tracking-wider text-[#777B77]">Email</p>
                <a href={`mailto:${contact.email}`} className="text-sm font-medium mt-1 block">
                  {contact.email}
                </a>
              </div>
            </div>
          )}

          <div className="pt-4 flex flex-wrap gap-3">
            <a
              href={
                contact.googleMapsDirectionsUrl ||
                'https://www.google.com/maps/search/?api=1&query=Alandurai,Coimbatore,Tamil+Nadu,India'
              }
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#151817] text-white text-xs font-medium px-5 py-3"
            >
              <Navigation className="w-4 h-4" />
              {t('location.getDirections')}
            </a>
            {whatsappClean && (
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#248A59] text-white text-xs font-medium px-5 py-3"
              >
                <MessageCircle className="w-4 h-4" />
                {t('location.whatsappDesk')}
              </a>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-3xl overflow-hidden border border-[#E7E5DE] shadow-ios-lg aspect-[16/10]">
            <iframe
              title="Aadhi Aanandha Palace Map"
              src={
                contact.googleMapsEmbedUrl ||
                'https://www.google.com/maps?q=Alandurai,Coimbatore,Tamil+Nadu,India&output=embed'
              }
              className="w-full h-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
