import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Search, Users, DoorOpen } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { addDaysISO, calculateNights, getTodayLocalISO } from '../utils/dateUtils';

export default function BookingSearchWidget({ initialValues = {}, onSearchResults, compact = false }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const today = getTodayLocalISO();

  const [checkIn, setCheckIn] = useState(initialValues.checkIn || today);
  const [checkOut, setCheckOut] = useState(initialValues.checkOut || addDaysISO(today, 1));
  const [guests, setGuests] = useState(Number(initialValues.guests || 2));
  const [rooms, setRooms] = useState(Number(initialValues.rooms || 1));
  const [error, setError] = useState('');

  const nights = calculateNights(checkIn, checkOut);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (checkIn < today) {
      setError(t('search.pastDateError'));
      return;
    }
    if (nights <= 0) {
      setError(t('search.checkoutOrderError'));
      return;
    }

    if (onSearchResults) {
      onSearchResults({ checkIn, checkOut, guests, rooms });
    } else {
      navigate(
        `/book?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(
          checkOut
        )}&guests=${guests}&rooms=${rooms}`
      );
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-[24px] bg-[#F5F5F7] border border-[#D2D2D7]/70 p-4 sm:p-5 ${
        compact ? '' : 'max-w-[1160px] mx-auto'
      }`}
    >
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="col-span-1 lg:col-span-3 min-w-0">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1D1D1F] shrink-0" />
            <span className="truncate">{t('search.checkIn')}</span>
          </label>
          <input
            type="date"
            min={today}
            value={checkIn}
            onChange={(e) => {
              const nextIn = e.target.value;
              setCheckIn(nextIn);
              if (nextIn >= checkOut) {
                setCheckOut(addDaysISO(nextIn, 1));
              }
            }}
            className="w-full rounded-xl border border-[#D2D2D7] bg-white px-3 sm:px-3.5 py-2.5 text-base sm:text-sm text-[#1D1D1F] focus:outline-none focus:ring-2 focus:ring-[#0071E3]/30 focus:border-[#0071E3]"
            required
          />
        </div>

        <div className="col-span-1 lg:col-span-3 min-w-0">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] mb-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#1D1D1F] shrink-0" />
            <span className="truncate">{t('search.checkOut')}</span>
          </label>
          <input
            type="date"
            min={addDaysISO(checkIn, 1)}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full rounded-xl border border-[#D2D2D7] bg-white px-3 sm:px-3.5 py-2.5 text-base sm:text-sm text-[#1D1D1F] focus:outline-none focus:ring-2 focus:ring-[#0071E3]/30 focus:border-[#0071E3]"
            required
          />
        </div>

        <div className="col-span-1 lg:col-span-2 min-w-0">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] mb-1.5">
            <Users className="w-3.5 h-3.5 text-[#1D1D1F] shrink-0" />
            <span className="truncate">{t('search.guests')}</span>
          </label>
          <select
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="w-full rounded-xl border border-[#D2D2D7] bg-white px-3 sm:px-3.5 py-2.5 text-base sm:text-sm text-[#1D1D1F] focus:outline-none focus:ring-2 focus:ring-[#0071E3]/30"
          >
            {Array.from({ length: 18 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-1 lg:col-span-2 min-w-0">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#6E6E73] mb-1.5">
            <DoorOpen className="w-3.5 h-3.5 text-[#1D1D1F] shrink-0" />
            <span className="truncate">{t('search.rooms')}</span>
          </label>
          <select
            value={rooms}
            onChange={(e) => setRooms(Number(e.target.value))}
            className="w-full rounded-xl border border-[#D2D2D7] bg-white px-3 sm:px-3.5 py-2.5 text-base sm:text-sm text-[#1D1D1F] focus:outline-none focus:ring-2 focus:ring-[#0071E3]/30"
          >
            {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        <div className="col-span-2 lg:col-span-2">
          <button
            type="submit"
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-medium text-sm px-4 py-3 transition active:scale-[0.98]"
          >
            <Search className="w-4 h-4" />
            <span>{t('search.searchBtn')}</span>
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6E73]">
        <span>
          {nights > 0
            ? `${nights} ${nights === 1 ? t('search.night') : t('search.nights')}`
            : ''}
        </span>
        {error && <span className="text-[#C94B4B] font-medium">{error}</span>}
      </div>
    </form>
  );
}
