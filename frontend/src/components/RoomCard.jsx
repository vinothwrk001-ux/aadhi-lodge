import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatINR } from '../utils/dateUtils';

export default function RoomCard({ room, unavailableReason = null, bookQuery = '' }) {
  const { t, pickLocalized } = useLanguage();
  const primaryImage =
    room.images?.find((img) => img.isPrimary)?.url ||
    room.images?.[0]?.url ||
    '/images/room-interior.jpg';

  const pricePerNight = room.quote?.pricePerNight ?? room.basePrice ?? 0;
  const hasConfiguredPrice = room.pricingConfigured && Number(pricePerNight) > 0;

  const isAvailable = !unavailableReason && room.availabilityStatus === 'available';

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.22, ease: 'easeOut' }}
      className="group h-full bg-white rounded-[18px] sm:rounded-[24px] p-3 sm:p-6 lg:p-7 flex flex-col justify-between transition-shadow hover:shadow-ios-lg border border-[#D2D2D7]/40"
    >
      <div>
        {/* Product-style Centered Room Image */}
        <div className="relative aspect-[4/3] rounded-xl sm:rounded-2xl overflow-hidden bg-[#F5F5F7] mb-3 sm:mb-6">
          <img
            src={primaryImage}
            alt={pickLocalized(room.roomName, `Room ${room.roomNumber}`)}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
          <span
            className={`absolute top-2 right-2 sm:top-3 sm:right-3 rounded-full px-2 sm:px-2.5 py-0.5 text-[9px] sm:text-[11px] font-medium backdrop-blur-md ${
              isAvailable
                ? 'bg-white/90 text-[#248A59]'
                : 'bg-white/90 text-[#C94B4B]'
            }`}
          >
            {unavailableReason === 'reserved'
              ? t('rooms.reserved')
              : unavailableReason === 'maintenance' || room.availabilityStatus === 'maintenance'
                ? t('rooms.maintenance')
                : isAvailable
                  ? t('rooms.available')
                  : t('rooms.inactive')}
          </span>
        </div>

        <div className="text-center space-y-1 sm:space-y-1.5">
          <p className="text-[9px] sm:text-[11px] font-semibold uppercase tracking-[0.04em] sm:tracking-[0.06em] text-[#BF4800] truncate">
            #{room.roomNumber} • {room.floor === 'ground' ? t('rooms.groundFloor') : t('rooms.firstFloor')}
          </p>

          <h3 className="text-[15px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] leading-tight">
            {pickLocalized(room.roomName, `Room ${room.roomNumber}`)}
          </h3>

          <p className="hidden sm:line-clamp-2 text-[13px] text-[#6E6E73] leading-snug max-w-xs mx-auto">
            {pickLocalized(room.description)}
          </p>

          {/* Spec dots */}
          <p className="text-[10px] sm:text-[12px] text-[#6E6E73] pt-0.5 sm:pt-2 leading-snug">
            {room.isAC ? t('rooms.fullAc') : 'Non-AC'} • {t('rooms.guestsMax', { count: room.maxGuests })}
            <span className="hidden sm:inline"> • Wi-Fi • Parking</span>
          </p>
        </div>
      </div>

      <div className="mt-3 sm:mt-6 pt-3 sm:pt-5 border-t border-[#D2D2D7]/50 text-center space-y-2.5 sm:space-y-4">
        <div>
          {hasConfiguredPrice ? (
            <p className="text-[13px] sm:text-[15px] font-semibold text-[#1D1D1F]">
              {formatINR(pricePerNight)}{' '}
              <span className="font-normal text-[#6E6E73] text-[11px] sm:text-[13px]">
                {t('rooms.perNight')}
              </span>
            </p>
          ) : (
            <p className="text-[10px] sm:text-[12px] font-medium text-[#6E6E73] leading-tight">
              {t('rooms.tariffPending')}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-4">
          {isAvailable && (
            <Link
              to={`/book${bookQuery || `?roomId=${room._id}`}`}
              className="w-full sm:w-auto rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-[11px] sm:text-[13px] font-medium px-3.5 sm:px-5 py-1.5 sm:py-2 transition"
            >
              {t('rooms.bookNow')}
            </Link>
          )}
          <Link
            to={`/rooms/${room._id}`}
            className="inline-flex items-center justify-center text-[11px] sm:text-[13px] font-normal text-[#0071E3] hover:underline py-0.5"
          >
            <span>{t('rooms.viewDetails')}</span>
            <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 ml-0.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
