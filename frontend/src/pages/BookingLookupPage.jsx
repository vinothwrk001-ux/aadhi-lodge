import { useState } from 'react';
import { Loader2, Search, XCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { cancelBookingAsCustomer, lookupBooking } from '../services/publicApi';
import { formatDisplayDate, formatINR } from '../utils/dateUtils';

export default function BookingLookupPage() {
  const { lang, t } = useLanguage();
  const { showToast } = useToast();

  const [bookingReference, setBookingReference] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const handleLookup = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await lookupBooking({
        bookingReference: bookingReference.trim(),
        phone: phone.trim()
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (e) => {
    e.preventDefault();
    setCancelling(true);
    try {
      const res = await cancelBookingAsCustomer({
        bookingReference: result.booking.bookingReference,
        phone: phone.trim(),
        reason: cancelReason || 'Guest requested cancellation'
      });
      setResult((prev) => ({ ...prev, booking: res.booking }));
      setShowCancelModal(false);
      showToast(t('lookup.cancelledBanner'), 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCancelling(false);
    }
  };

  const b = result?.booking;
  const canCancel =
    b && !['cancelled', 'checked_out', 'expired'].includes(b.bookingStatus);

  return (
    <div className="pt-20 sm:pt-28 pb-24 max-w-3xl mx-auto px-4 sm:px-6">
      <div className="mb-8">
        <h1 className="text-[30px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#1D1D1F]">
          {t('lookup.title')}
        </h1>
        <p className="text-sm sm:text-base text-[#6E6E73] mt-2">{t('lookup.subtitle')}</p>
      </div>

      <form onSubmit={handleLookup} className="ios-card p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="text"
            value={bookingReference}
            onChange={(e) => setBookingReference(e.target.value)}
            placeholder={t('lookup.referencePlaceholder')}
            className="rounded-xl border border-[#D2D2D7] bg-[#F5F5F7] px-4 py-3 text-base sm:text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#0071E3]/30"
            required
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t('lookup.phonePlaceholder')}
            className="rounded-xl border border-[#D2D2D7] bg-[#F5F5F7] px-4 py-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0071E3]/30"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-sm font-medium px-6 py-3 transition"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span>{t('lookup.searchBtn')}</span>
        </button>
      </form>

      {b && (
        <div className="mt-8 ios-card p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E7E5DE] pb-4">
            <div>
              <p className="text-xs text-[#777B77]">{t('booking.bookingReference')}</p>
              <h2 className="font-serif text-2xl font-semibold text-[#171A19]">
                {b.bookingReference}
              </h2>
            </div>
            <span className="rounded-full bg-[#F0EEE8] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#171A19]">
              {b.bookingStatus.replace('_', ' ')}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#777B77]">{t('search.checkIn')}</p>
              <p className="font-medium mt-0.5">{formatDisplayDate(b.checkInDate, lang)}</p>
            </div>
            <div>
              <p className="text-xs text-[#777B77]">{t('search.checkOut')}</p>
              <p className="font-medium mt-0.5">{formatDisplayDate(b.checkOutDate, lang)}</p>
            </div>
            <div>
              <p className="text-xs text-[#777B77]">{t('search.rooms')}</p>
              <p className="font-medium mt-0.5">
                {b.rooms.map((r) => `#${r.roomNumber}`).join(', ')}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#777B77]">{t('booking.guestCount')}</p>
              <p className="font-medium mt-0.5">{b.guestCount}</p>
            </div>
            <div>
              <p className="text-xs text-[#777B77]">{t('booking.totalPayable')}</p>
              <p className="font-medium mt-0.5">{formatINR(b.totalAmount)}</p>
            </div>
            <div>
              <p className="text-xs text-[#777B77]">Payment</p>
              <p className="font-medium mt-0.5 uppercase">{b.paymentStatus}</p>
            </div>
          </div>

          {canCancel && (
            <div className="pt-3 border-t border-[#E7E5DE] flex justify-end">
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C94B4B]/40 text-[#C94B4B] hover:bg-[#C94B4B]/10 px-5 py-2 text-xs font-semibold transition"
              >
                <XCircle className="w-4 h-4" />
                {t('lookup.cancelBtn')}
              </button>
            </div>
          )}
        </div>
      )}

      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleCancel} className="ios-card max-w-md w-full p-6 space-y-4">
            <h3 className="font-serif text-xl font-semibold">{t('lookup.cancelBtn')}</h3>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t('lookup.cancelReason')}
              rows={3}
              required
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="rounded-full border border-[#E7E5DE] px-4 py-2 text-xs font-medium"
              >
                {t('booking.back')}
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="rounded-full bg-[#C94B4B] text-white px-5 py-2 text-xs font-medium"
              >
                {cancelling ? '...' : t('lookup.confirmCancel')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
