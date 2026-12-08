import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Car, Layers, Snowflake, Users, Wifi } from 'lucide-react';
import { usePublicRoom } from '../hooks/usePublicData';
import { useLanguage } from '../context/LanguageContext';
import { formatINR } from '../utils/dateUtils';

export default function RoomDetailPage() {
  const { id } = useParams();
  const { data: room, isLoading, isError } = usePublicRoom(id);
  const { t, pickLocalized } = useLanguage();
  const [activeImg, setActiveImg] = useState(0);

  if (isLoading) {
    return (
      <div className="pt-32 pb-20 max-w-6xl mx-auto px-4">
        <div className="h-96 rounded-3xl bg-white/70 animate-pulse" />
      </div>
    );
  }

  if (isError || !room) {
    return (
      <div className="pt-32 pb-20 max-w-3xl mx-auto px-4 text-center">
        <h1 className="font-serif text-3xl font-semibold">Room not found</h1>
        <Link to="/rooms" className="inline-block mt-6 rounded-full bg-[#151817] text-white px-6 py-3 text-sm">
          {t('rooms.allFloors')}
        </Link>
      </div>
    );
  }

  const images = room.images?.length ? room.images : [{ url: '/images/room-interior.jpg' }];
  const hasPrice = room.pricingConfigured && Number(room.basePrice) > 0;

  return (
    <div className="pt-20 sm:pt-28 pb-24 max-w-[1160px] mx-auto px-4 sm:px-6">
      <Link
        to="/rooms"
        className="inline-flex items-center gap-2 text-sm text-[#6E6E73] hover:text-[#1D1D1F] mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t('nav.rooms')}</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[16/10] rounded-3xl overflow-hidden bg-[#F0EEE8] border border-[#E7E5DE] shadow-ios">
            <img
              src={images[activeImg]?.url}
              alt={pickLocalized(room.roomName, `Room ${room.roomNumber}`)}
              className="w-full h-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImg(idx)}
                  className={`h-20 w-28 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                    activeImg === idx ? 'border-[#B99A64]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img src={img.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="ios-card p-6 sm:p-8 space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B99A64]">
                #{room.roomNumber} •{' '}
                {room.floor === 'ground' ? t('rooms.groundFloor') : t('rooms.firstFloor')}
              </p>
              <h1 className="font-serif text-3xl font-semibold text-[#171A19] mt-2">
                {pickLocalized(room.roomName, `Room ${room.roomNumber}`)}
              </h1>
              <p className="text-sm text-[#777B77] mt-1">
                {pickLocalized(room.category?.name || room.categoryLabel)}
              </p>
            </div>

            <p className="text-sm text-[#171A19]/80 leading-relaxed">
              {pickLocalized(room.description)}
            </p>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#777B77] mb-3">
                {t('rooms.facilitiesLabel')}
              </h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F3] p-3">
                  <Snowflake className="w-4 h-4 text-[#B99A64]" />
                  <span>{room.isAC ? t('rooms.fullAc') : 'Non-AC'}</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F3] p-3">
                  <Users className="w-4 h-4 text-[#B99A64]" />
                  <span>{t('rooms.guestsMax', { count: room.maxGuests })}</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F3] p-3">
                  <Wifi className="w-4 h-4 text-[#B99A64]" />
                  <span>Wi-Fi</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F3] p-3">
                  <Car className="w-4 h-4 text-[#B99A64]" />
                  <span>Parking</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F3] p-3 col-span-2">
                  <Layers className="w-4 h-4 text-[#B99A64]" />
                  <span>
                    {room.floor === 'ground' ? t('rooms.groundFloor') : t('rooms.firstFloor')}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E7E5DE] flex items-center justify-between gap-4">
              <div>
                {hasPrice ? (
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-semibold text-[#171A19]">
                      {formatINR(room.basePrice)}
                    </span>
                    <span className="text-xs text-[#777B77]">{t('rooms.perNight')}</span>
                  </div>
                ) : (
                  <span className="text-xs font-medium text-[#9E7F4B]">
                    {t('rooms.tariffPending')}
                  </span>
                )}
              </div>

              <Link
                to={`/book?roomId=${room._id}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#151817] hover:bg-[#B99A64] text-white text-sm font-medium px-6 py-3 transition"
              >
                <span>{t('rooms.bookNow')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
