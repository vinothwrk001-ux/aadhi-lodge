import { useState } from 'react';
import RoomCard from '../components/RoomCard';
import BookingSearchWidget from '../components/BookingSearchWidget';
import { usePublicRooms } from '../hooks/usePublicData';
import { useLanguage } from '../context/LanguageContext';

export default function RoomsPage() {
  const { data: rooms = [], isLoading } = usePublicRooms();
  const { t } = useLanguage();
  const [floor, setFloor] = useState('all');

  const filtered = floor === 'all' ? rooms : rooms.filter((r) => r.floor === floor);

  return (
    <div className="pt-24 pb-20 bg-[#F5F5F7] min-h-screen">
      <div className="bg-white pb-12 pt-4 border-b border-[#D2D2D7]/60">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl">
            <h1 className="text-[40px] sm:text-[52px] font-semibold tracking-[-0.03em] text-[#1D1D1F] leading-tight">
              {t('rooms.title')}
            </h1>
            <p className="text-[17px] text-[#6E6E73] mt-2">{t('rooms.subtitle')}</p>
          </div>
          <BookingSearchWidget compact />
        </div>
      </div>

      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-10">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-8">
          <h2 className="text-[28px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">
            Explore the line-up.
          </h2>
          <div className="inline-flex rounded-full bg-white border border-[#D2D2D7]/80 p-1">
            {[
              { key: 'all', label: t('rooms.allFloors') },
              { key: 'ground', label: t('rooms.groundFloor') },
              { key: 'first', label: t('rooms.firstFloor') }
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFloor(tab.key)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition ${
                  floor === tab.key
                    ? 'bg-[#1D1D1F] text-white'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 sm:h-96 rounded-[20px] sm:rounded-[24px] bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5 lg:gap-6">
            {filtered.map((room) => (
              <RoomCard key={room._id} room={room} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
