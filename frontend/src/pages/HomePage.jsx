import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  BedDouble,
  Building2,
  CalendarCheck,
  Car,
  ChevronRight,
  Image as ImageIcon,
  Layers,
  MapPin,
  Snowflake,
  Wifi,
  X
} from 'lucide-react';
import BookingSearchWidget from '../components/BookingSearchWidget';
import RoomCard from '../components/RoomCard';
import { usePublicRooms } from '../hooks/usePublicData';
import { useLanguage } from '../context/LanguageContext';
import { gsap, prefersReducedMotion } from '../animations/gsapSetup';

export default function HomePage() {
  const { siteData } = useOutletContext() || {};
  const { data: rooms = [], isLoading: roomsLoading } = usePublicRooms();
  const { t, pickLocalized } = useLanguage();

  const [floorFilter, setFloorFilter] = useState('all');
  const [lightboxImage, setLightboxImage] = useState(null);
  const pageRef = useRef(null);

  const settings = siteData?.settings;
  const gallery = siteData?.gallery || [];

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.apple-hero-in', {
        y: 20,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out'
      });

      gsap.utils.toArray('.reveal-section').forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true
          }
        });
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  const filteredRooms =
    floorFilter === 'all' ? rooms : rooms.filter((r) => r.floor === floorFilter);

  const heroImage = settings?.heroImageUrl || '/images/hero-palace.jpg';
  const aboutImage = settings?.aboutImageUrl || '/images/about-courtyard.jpg';
  const mapEmbedUrl =
    settings?.contact?.googleMapsEmbedUrl ||
    'https://www.google.com/maps?q=Alandurai,Coimbatore,Tamil+Nadu,India&output=embed';
  const directionsUrl =
    settings?.contact?.googleMapsDirectionsUrl ||
    'https://www.google.com/maps/search/?api=1&query=Alandurai,Coimbatore,Tamil+Nadu,India';

  // Apple Official Chapter Strip (mirrors Apple's Home / Explore Icon Strip)
  const chapterItems = [
    {
      label: t('rooms.allFloors'),
      badge: '9 Rooms',
      icon: BedDouble,
      action: () => {
        setFloorFilter('all');
        document.getElementById('rooms-lineup')?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    {
      label: t('rooms.groundFloor'),
      badge: '5 Rooms',
      icon: Layers,
      action: () => {
        setFloorFilter('ground');
        document.getElementById('rooms-lineup')?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    {
      label: t('rooms.firstFloor'),
      badge: '4 Rooms',
      icon: Building2,
      action: () => {
        setFloorFilter('first');
        document.getElementById('rooms-lineup')?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    {
      label: t('rooms.fullAc'),
      badge: 'All Rooms',
      icon: Snowflake,
      href: '#why-palace'
    },
    {
      label: 'Parking',
      icon: Car,
      href: '#why-palace'
    },
    {
      label: 'Wi-Fi',
      icon: Wifi,
      href: '#why-palace'
    },
    {
      label: t('nav.gallery'),
      icon: ImageIcon,
      href: '#gallery-showcase'
    },
    {
      label: t('nav.bookStay'),
      icon: CalendarCheck,
      to: '/book'
    }
  ];

  return (
    <div ref={pageRef} className="bg-white text-[#1D1D1F]">
      {/* Apple White Welcome Header + Chapter Strip */}
      <section className="pt-20 sm:pt-28 pb-8 sm:pb-12 bg-gradient-to-b from-white via-[#FCFBF9] to-white">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6">
          <div className="apple-hero-in flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 mb-8 sm:mb-11">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F7] border border-[#D2D2D7]/60 px-3.5 py-1 text-[11px] font-medium text-[#6E6E73] mb-3">
                <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#B99A64] to-[#BF4800]" />
                <span>{t('hero.eyebrow')}</span>
              </div>
              <h1 className="text-[32px] sm:text-[52px] lg:text-[62px] font-semibold tracking-[-0.035em] leading-[1.06] text-[#1D1D1F]">
                <span className="block text-[#6E6E73] font-medium text-[20px] sm:text-[26px] tracking-[-0.02em] mb-1">
                  {t('hero.welcomePrefix')}
                </span>
                <span className="bg-gradient-to-r from-[#1D1D1F] via-[#5A4728] to-[#B99A64] bg-clip-text text-transparent">
                  {pickLocalized(settings?.heroTitle, t('brand.name'))}.
                </span>
              </h1>
              <p className="text-[17px] sm:text-[21px] font-medium tracking-[-0.02em] text-[#1D1D1F]/80 mt-2.5">
                {pickLocalized(settings?.heroTagline, t('brand.tagline'))}
              </p>
            </div>
          </div>

          {/* Apple Chapter Icon Strip */}
          <div className="apple-hero-in flex items-start justify-start md:justify-center gap-4 sm:gap-8 overflow-x-auto snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 pb-2 no-scrollbar">
            {chapterItems.map((item) => {
              const Icon = item.icon;
              const inner = (
                <div className="flex flex-col items-center text-center w-[74px] sm:w-[78px] shrink-0 snap-start group cursor-pointer">
                  <div className="h-11 w-11 rounded-2xl bg-[#F5F5F7] group-hover:bg-[#E8E8ED] flex items-center justify-center text-[#1D1D1F] transition-colors mb-2">
                    <Icon className="w-5 h-5 stroke-[1.6]" />
                  </div>
                  <span className="text-[11px] sm:text-[12px] font-normal text-[#1D1D1F] group-hover:text-[#0071E3] leading-tight transition-colors">
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="text-[10px] font-normal text-[#BF4800] mt-0.5">
                      {item.badge}
                    </span>
                  )}
                </div>
              );

              if (item.to) {
                return (
                  <Link key={item.label} to={item.to}>
                    {inner}
                  </Link>
                );
              }
              if (item.href) {
                return (
                  <a key={item.label} href={item.href}>
                    {inner}
                  </a>
                );
              }
              return (
                <button key={item.label} type="button" onClick={item.action}>
                  {inner}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Apple Feature Hero Showcase + Availability Bar */}
      <section className="bg-white pb-14 sm:pb-20">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-5 sm:space-y-6">
          <div className="apple-hero-in relative rounded-[24px] sm:rounded-[30px] overflow-hidden bg-[#1D1D1F] min-h-[380px] sm:min-h-[440px] lg:aspect-[21/9] shadow-ios-lg">
            <img
              src={heroImage}
              alt={t('brand.name')}
              className="absolute inset-0 w-full h-full object-cover opacity-90 scale-[1.01]"
            />
            <div className="absolute inset-0 bg-gradient-to-tr from-[#121416]/90 via-[#1D1D1F]/45 to-[#B99A64]/20 flex flex-col justify-end p-6 sm:p-10 lg:p-14 text-white">
              <p className="inline-flex items-center gap-2 self-start rounded-full bg-white/15 backdrop-blur-md border border-white/20 px-3.5 py-1 text-[11px] font-medium text-[#F3E3C3] mb-3">
                {t('hero.eyebrow')}
              </p>
              <h2 className="text-2xl sm:text-3xl lg:text-[40px] font-semibold tracking-[-0.025em] max-w-2xl leading-[1.12]">
                {t('hero.welcomeCtaTitle')}
              </h2>
              <p className="text-xs sm:text-sm text-white/80 max-w-xl mt-2 leading-relaxed">
                {t('hero.welcomeCtaBody')}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-3 sm:gap-4">
                <Link
                  to="/book"
                  className="rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs sm:text-sm font-medium px-6 py-2.5 shadow-sm transition"
                >
                  {t('hero.bookYourStay')}
                </Link>
                <a
                  href="#rooms-lineup"
                  className="inline-flex items-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs sm:text-sm font-medium text-white px-5 py-2.5 transition"
                >
                  <span>{t('hero.exploreRooms')}</span>
                  <ChevronRight className="w-4 h-4 ml-0.5" />
                </a>
              </div>
            </div>
          </div>

          <BookingSearchWidget />

          {/* Apple Editorial Welcome Statement Card */}
          <div className="rounded-[26px] bg-gradient-to-br from-[#F5F5F7] via-[#FAF8F4] to-[#EFEAE0] border border-[#E2DDD2] p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9E7F4B]">
                {t('about.eyebrow')}
              </p>
              <h2 className="text-[22px] sm:text-[28px] font-semibold tracking-[-0.025em] text-[#1D1D1F] leading-snug">
                {pickLocalized(settings?.heroSubtitle, t('brand.subtitle'))}
              </h2>
              <p className="text-sm text-[#6E6E73] leading-relaxed">
                {pickLocalized(settings?.aboutContent)}
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-white p-3.5 shadow-ios">
                <p className="text-xl sm:text-2xl font-semibold text-[#1D1D1F]">9</p>
                <p className="text-[11px] text-[#6E6E73] mt-0.5">{t('search.rooms')}</p>
              </div>
              <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-white p-3.5 shadow-ios">
                <p className="text-xl sm:text-2xl font-semibold text-[#9E7F4B]">2</p>
                <p className="text-[11px] text-[#6E6E73] mt-0.5">Floors</p>
              </div>
              <div className="rounded-2xl bg-white/85 backdrop-blur-sm border border-white p-3.5 shadow-ios">
                <p className="text-xl sm:text-2xl font-semibold text-[#0071E3]">100%</p>
                <p className="text-[11px] text-[#6E6E73] mt-0.5">{t('rooms.fullAc')}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Apple #F5F5F7 "Explore the line-up." Section (Exact Screenshot Contrast Band) */}
      <section id="rooms-lineup" className="reveal-section bg-[#F5F5F7] py-14 sm:py-24">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 sm:mb-12">
            <div>
              <h2 className="text-[28px] sm:text-[42px] lg:text-[48px] font-semibold tracking-[-0.03em] text-[#1D1D1F] leading-[1.08]">
                Explore the line-up.
              </h2>
              <p className="text-[15px] sm:text-[17px] text-[#6E6E73] mt-2 max-w-2xl">
                {t('rooms.subtitle')}
              </p>
            </div>

            <div className="inline-flex flex-wrap rounded-full bg-white border border-[#D2D2D7]/80 p-1 self-start">
              {[
                { key: 'all', label: t('rooms.allFloors') },
                { key: 'ground', label: t('rooms.groundFloor') },
                { key: 'first', label: t('rooms.firstFloor') }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFloorFilter(tab.key)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                    floorFilter === tab.key
                      ? 'bg-[#1D1D1F] text-white'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {roomsLoading ? (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-72 sm:h-96 rounded-[20px] sm:rounded-[24px] bg-white animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
              {filteredRooms.map((room) => (
                <RoomCard key={room._id} room={room} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Apple White #FFFFFF Feature & About Bento Grid */}
      <section id="why-palace" className="reveal-section bg-white py-20 sm:py-24">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-12">
          <div>
            <h2 className="text-[34px] sm:text-[44px] font-semibold tracking-[-0.03em] text-[#1D1D1F] leading-[1.08]">
              {pickLocalized(settings?.aboutTitle, 'Thoughtful Hospitality in Alandurai.')}
            </h2>
            <p className="text-[17px] text-[#6E6E73] mt-3 max-w-3xl leading-relaxed">
              {pickLocalized(settings?.aboutContent)}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 rounded-[28px] overflow-hidden bg-[#F5F5F7]">
              <img
                src={aboutImage}
                alt="Aadhi Aanandha Palace courtyard"
                loading="lazy"
                className="w-full h-full min-h-[300px] object-cover"
              />
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                {
                  icon: Snowflake,
                  title: t('facilities.ac.title'),
                  desc: t('facilities.ac.desc'),
                  tone: 'from-[#F2F7FC] to-[#E9F1FA] border-[#D8E6F5]',
                  iconColor: 'text-[#0071E3]'
                },
                {
                  icon: Car,
                  title: t('facilities.parking.title'),
                  desc: t('facilities.parking.desc'),
                  tone: 'from-[#FAF7F0] to-[#F3ECE0] border-[#E6DEC9]',
                  iconColor: 'text-[#9E7F4B]'
                },
                {
                  icon: Wifi,
                  title: t('facilities.wifi.title'),
                  desc: t('facilities.wifi.desc'),
                  tone: 'from-[#F2F9F5] to-[#E6F3EC] border-[#D2E8DA]',
                  iconColor: 'text-[#248A59]'
                },
                {
                  icon: Layers,
                  title: t('about.floorsTitle'),
                  desc: t('about.floorsDesc'),
                  tone: 'from-[#F5F5F7] to-[#ECECEF] border-[#DFDFE4]',
                  iconColor: 'text-[#1D1D1F]'
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className={`rounded-[24px] bg-gradient-to-br ${item.tone} border p-6 flex flex-col justify-between`}
                  >
                    <Icon className={`w-7 h-7 ${item.iconColor} stroke-[1.6] mb-4`} />
                    <div>
                      <h3 className="text-[18px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                        {item.title}
                      </h3>
                      <p className="text-[13px] text-[#6E6E73] mt-1.5 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Apple #F5F5F7 Visual Gallery */}
      {gallery.length > 0 && (
        <section id="gallery-showcase" className="reveal-section bg-[#F5F5F7] py-20 sm:py-24">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6">
            <div className="flex items-end justify-between gap-4 mb-10">
              <h2 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#1D1D1F]">
                {t('gallery.title')}
              </h2>
              <Link
                to="/gallery"
                className="inline-flex items-center text-[15px] text-[#0071E3] hover:underline shrink-0"
              >
                <span>{t('nav.gallery')}</span>
                <ChevronRight className="w-4 h-4 ml-0.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {gallery.slice(0, 8).map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => setLightboxImage(item)}
                  className="group relative aspect-[4/3] rounded-[22px] overflow-hidden bg-white text-left shadow-ios"
                >
                  <img
                    src={item.imageUrl}
                    alt={pickLocalized(item.altText || item.title, 'Aadhi Aanandha Palace')}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/70 to-transparent">
                    <span className="text-xs font-medium text-white">
                      {pickLocalized(item.title)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Location Band */}
      <section className="reveal-section bg-white py-20 sm:py-24">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
              {t('location.title')}
            </h2>
            <div className="flex items-start gap-2.5 text-[15px] text-[#6E6E73]">
              <MapPin className="w-5 h-5 text-[#1D1D1F] shrink-0 mt-0.5" />
              <span>
                {pickLocalized(
                  settings?.contact?.address,
                  'Aadhi Aanandha Palace, Alandurai, Coimbatore, Tamil Nadu, India'
                )}
              </span>
            </div>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-sm font-medium px-6 py-2.5 transition"
              >
                {t('location.getDirections')}
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center text-sm font-medium text-[#0071E3] hover:underline"
              >
                <span>{t('nav.contact')}</span>
                <ChevronRight className="w-4 h-4 ml-0.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-[28px] overflow-hidden border border-[#D2D2D7]/60 shadow-ios aspect-[16/10] bg-[#F5F5F7]">
              <iframe
                title="Aadhi Aanandha Palace Location Map"
                src={mapEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Lightbox Modal */}
      <AnimatePresence>
        {lightboxImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxImage(null)}
            className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-6 right-6 rounded-full bg-white/15 text-white p-2.5"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>
            <div onClick={(e) => e.stopPropagation()} className="max-w-4xl w-full">
              <img
                src={lightboxImage.imageUrl}
                alt={pickLocalized(lightboxImage.title)}
                className="w-full max-h-[80vh] object-contain rounded-2xl"
              />
              <p className="text-center text-sm text-white/85 mt-3">
                {pickLocalized(lightboxImage.title)}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
