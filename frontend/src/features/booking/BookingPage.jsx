import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  MessageSquare,
  Printer,
  ShieldCheck,
  Snowflake,
  Users
} from 'lucide-react';
import BookingSearchWidget from '../../components/BookingSearchWidget';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import {
  checkRoomAvailability,
  createBooking,
  createPaymentOrder,
  fetchBookingQuote,
  verifyPayment
} from '../../services/publicApi';
import { addDaysISO, formatDisplayDate, formatINR, getTodayLocalISO } from '../../utils/dateUtils';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

export default function BookingPage() {
  const { siteData } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, t, pickLocalized } = useLanguage();
  const { showToast } = useToast();

  const today = getTodayLocalISO();
  const initialCheckIn = searchParams.get('checkIn') || today;
  const initialCheckOut = searchParams.get('checkOut') || addDaysISO(initialCheckIn, 1);
  const initialGuests = Number(searchParams.get('guests') || 2);
  const initialRooms = Number(searchParams.get('rooms') || 1);
  const preselectedRoomId = searchParams.get('roomId') || '';

  const [step, setStep] = useState(searchParams.get('checkIn') ? 2 : 1);
  const [searchCriteria, setSearchCriteria] = useState({
    checkIn: initialCheckIn,
    checkOut: initialCheckOut,
    guests: initialGuests,
    rooms: initialRooms
  });
  const [availability, setAvailability] = useState(null);
  const [loadingAvail, setLoadingAvail] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState(
    preselectedRoomId ? [preselectedRoomId] : []
  );

  const [guestInfo, setGuestInfo] = useState(null);
  const [serverQuote, setServerQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [bookingRecord, setBookingRecord] = useState(null);
  const [attemptKey, setAttemptKey] = useState('');
  const [paymentGatewayConfigured, setPaymentGatewayConfigured] = useState(true);
  const [paymentGatewayMode, setPaymentGatewayMode] = useState('unconfigured');
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [confirmedData, setConfirmedData] = useState(null);

  const guestSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(2, t('validation.required')).max(120),
        phone: z
          .string()
          .trim()
          .regex(/^[0-9+\-\s]{10,16}$/, t('validation.invalidPhone')),
        whatsappNumber: z
          .string()
          .trim()
          .regex(/^[0-9+\-\s]{10,16}$/, t('validation.invalidPhone'))
          .or(z.literal(''))
          .optional(),
        email: z.string().trim().email(t('validation.invalidEmail')).or(z.literal('')).optional(),
        guestCount: z.coerce.number().int().min(1).max(36),
        idPolicyReference: z.string().trim().max(80).optional(),
        specialRequests: z.string().trim().max(500).optional(),
        idPolicyAccepted: z.literal(true, {
          errorMap: () => ({ message: t('validation.consentRequired') })
        }),
        whatsappOptIn: z.boolean().optional()
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(guestSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      whatsappNumber: '',
      email: '',
      guestCount: searchCriteria.guests,
      idPolicyReference: '',
      specialRequests: '',
      idPolicyAccepted: false,
      whatsappOptIn: true
    }
  });

  const runAvailabilitySearch = async (criteria) => {
    setLoadingAvail(true);
    try {
      const data = await checkRoomAvailability(criteria);
      setAvailability(data);
      setSearchCriteria(criteria);
      setSearchParams({
        checkIn: criteria.checkIn,
        checkOut: criteria.checkOut,
        guests: String(criteria.guests),
        rooms: String(criteria.rooms)
      });

      // Keep only still-available preselected rooms
      const availIds = new Set(data.availableRooms.map((r) => r._id));
      setSelectedRoomIds((prev) => prev.filter((id) => availIds.has(id)));
      setStep(2);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setLoadingAvail(false);
    }
  };

  useEffect(() => {
    if (step === 2 && !availability) {
      runAvailabilitySearch(searchCriteria);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedRooms = useMemo(() => {
    if (!availability) return [];
    const map = new Map(availability.availableRooms.map((r) => [r._id, r]));
    return selectedRoomIds.map((id) => map.get(id)).filter(Boolean);
  }, [availability, selectedRoomIds]);

  const totalCapacity = selectedRooms.reduce((sum, r) => sum + (r.maxGuests || 0), 0);
  const allSelectedHaveTariff =
    selectedRooms.length > 0 &&
    selectedRooms.every((r) => r.pricingConfigured && Number(r.basePrice) > 0);

  const toggleRoomSelection = (roomId) => {
    setSelectedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  };

  const handleGuestSubmit = async (formData) => {
    if (formData.guestCount > totalCapacity) {
      showToast(t('booking.capacityWarning', { cap: totalCapacity }), 'error');
      return;
    }
    setGuestInfo(formData);
    setQuoteLoading(true);
    try {
      const quote = await fetchBookingQuote({
        roomIds: selectedRoomIds,
        checkIn: searchCriteria.checkIn,
        checkOut: searchCriteria.checkOut
      });
      setServerQuote(quote);
      setAttemptKey(
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? `web_${crypto.randomUUID()}`
          : `web_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      );
      setStep(4);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleCreateHoldAndProceed = async () => {
    setSubmittingBooking(true);
    setPaymentError('');
    try {
      const idempotencyKey =
        attemptKey ||
        `web_${Date.now()}_${searchCriteria.checkIn}_${searchCriteria.checkOut}_${guestInfo.phone}`;
      const res = await createBooking({
        roomIds: selectedRoomIds,
        checkIn: searchCriteria.checkIn,
        checkOut: searchCriteria.checkOut,
        guestCount: guestInfo.guestCount,
        guest: {
          fullName: guestInfo.fullName,
          phone: guestInfo.phone,
          whatsappNumber: guestInfo.whatsappNumber || guestInfo.phone,
          email: guestInfo.email || '',
          idPolicyReference: guestInfo.idPolicyReference || ''
        },
        specialRequests: guestInfo.specialRequests || '',
        idPolicyAccepted: true,
        whatsappOptIn: Boolean(guestInfo.whatsappOptIn),
        language: lang,
        idempotencyKey
      });
      setBookingRecord(res.booking);
      setPaymentGatewayConfigured(res.paymentGatewayConfigured);
      setPaymentGatewayMode(res.paymentGatewayMode || (res.paymentGatewayConfigured ? 'test' : 'unconfigured'));
      setStep(5);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    if (!bookingRecord) return;
    setPaymentProcessing(true);
    setPaymentError('');

    try {
      const orderData = await createPaymentOrder(bookingRecord._id);
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK.');
      }

      const options = {
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Aadhi Aanandha Palace',
        description: `Reservation ${orderData.bookingReference}`,
        order_id: orderData.orderId,
        prefill: orderData.prefill,
        theme: { color: '#B99A64' },
        handler: async (response) => {
          try {
            const verified = await verifyPayment({
              bookingId: bookingRecord._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature
            });
            setConfirmedData(verified);
            setStep(6);
            showToast(t('booking.step6Title'), 'success');
          } catch (verifyErr) {
            setPaymentError(extractErrorMessage(verifyErr, t('booking.paymentFailed')));
          } finally {
            setPaymentProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setPaymentProcessing(false);
            setPaymentError(t('booking.paymentFailed'));
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setPaymentProcessing(false);
        setPaymentError(resp?.error?.description || t('booking.paymentFailed'));
      });
      rzp.open();
    } catch (err) {
      setPaymentProcessing(false);
      const code = err?.response?.data?.code;
      if (code === 'PAYMENT_GATEWAY_NOT_CONFIGURED') {
        setPaymentGatewayConfigured(false);
      } else {
        setPaymentError(extractErrorMessage(err));
      }
    }
  };

  const stepItems = [
    { num: 1, label: t('booking.steps.search') },
    { num: 2, label: t('booking.steps.selectRoom') },
    { num: 3, label: t('booking.steps.guestInfo') },
    { num: 4, label: t('booking.steps.summary') },
    { num: 5, label: t('booking.steps.payment') },
    { num: 6, label: t('booking.steps.confirmation') }
  ];

  const holdMinutes = siteData?.settings?.bookingConfig?.holdMinutes || 15;

  return (
    <div className="pt-20 sm:pt-28 pb-24 max-w-[1024px] mx-auto px-4 sm:px-6">
      {/* Mobile-friendly + Desktop Stepper Header */}
      <div className="mb-8 sm:mb-10 space-y-3">
        <div className="flex sm:hidden items-center justify-between text-xs font-medium text-[#6E6E73]">
          <span>
            Step {step} of {stepItems.length}
          </span>
          <span className="text-[#1D1D1F] font-semibold">
            {stepItems.find((s) => s.num === step)?.label}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-1">
          {stepItems.map((item) => {
            const active = step === item.num;
            const done = step > item.num;
            return (
              <div key={item.num} className="flex items-center gap-2 shrink-0">
                <div
                  className={`h-8 w-8 rounded-full flex items-center justify-center text-xs font-semibold transition ${
                    done
                      ? 'bg-[#248A59] text-white'
                      : active
                        ? 'bg-[#0071E3] text-white ring-4 ring-[#0071E3]/20'
                        : 'bg-[#F5F5F7] text-[#6E6E73]'
                  }`}
                >
                  {done ? <Check className="w-4 h-4" /> : item.num}
                </div>
                <span
                  className={`text-xs font-medium hidden sm:inline ${
                    active ? 'text-[#1D1D1F]' : 'text-[#6E6E73]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* STEP 1: Search Dates */}
        {step === 1 && (
          <motion.div
            key="step-1"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="space-y-6"
          >
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171A19]">
              {t('booking.step1Title')}
            </h1>
            <BookingSearchWidget
              initialValues={searchCriteria}
              onSearchResults={runAvailabilitySearch}
              compact
            />
          </motion.div>
        )}

        {/* STEP 2: Select Available Rooms */}
        {step === 2 && (
          <motion.div
            key="step-2"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-[#171A19]">
                  {t('booking.step2Title')}
                </h1>
                <p className="text-sm text-[#777B77] mt-1">
                  {formatDisplayDate(searchCriteria.checkIn, lang)} →{' '}
                  {formatDisplayDate(searchCriteria.checkOut, lang)} •{' '}
                  {availability?.nights || 1} {t('search.nights')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E7E5DE] bg-white px-4 py-2 text-xs font-medium hover:border-[#171A19]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('booking.back')}
              </button>
            </div>

            {loadingAvail ? (
              <div className="py-16 flex items-center justify-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#B99A64]" />
              </div>
            ) : availability?.availableRooms?.length === 0 ? (
              <div className="ios-card p-10 text-center space-y-4">
                <AlertTriangle className="w-10 h-10 text-[#B99A64] mx-auto" />
                <p className="text-base text-[#171A19] font-medium">{t('booking.step2Empty')}</p>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full bg-[#151817] text-white text-sm px-6 py-2.5"
                >
                  {t('booking.back')}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {availability?.availableRooms.map((room) => {
                    const selected = selectedRoomIds.includes(room._id);
                    const hasTariff = room.pricingConfigured && Number(room.basePrice) > 0;
                    const img =
                      room.images?.find((i) => i.isPrimary)?.url ||
                      room.images?.[0]?.url ||
                      '/images/room-interior.jpg';

                    return (
                      <div
                        key={room._id}
                        onClick={() => toggleRoomSelection(room._id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') toggleRoomSelection(room._id);
                        }}
                        className={`cursor-pointer rounded-3xl border-2 p-4 transition flex flex-col sm:flex-row gap-4 bg-white ${
                          selected
                            ? 'border-[#0071E3] ring-4 ring-[#0071E3]/10 shadow-ios'
                            : 'border-[#D2D2D7]/70 hover:border-[#0071E3]/50'
                        }`}
                      >
                        <img
                          src={img}
                          alt={pickLocalized(room.roomName)}
                          className="w-full sm:w-32 h-44 sm:h-28 rounded-2xl object-cover shrink-0 bg-[#F5F5F7]"
                        />
                        <div className="flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B99A64]">
                                  #{room.roomNumber} •{' '}
                                  {room.floor === 'ground'
                                    ? t('rooms.groundFloor')
                                    : t('rooms.firstFloor')}
                                </p>
                                <h3 className="font-serif text-lg font-semibold text-[#171A19]">
                                  {pickLocalized(room.roomName)}
                                </h3>
                              </div>
                              <div
                                className={`h-6 w-6 rounded-full border flex items-center justify-center ${
                                  selected
                                    ? 'bg-[#B99A64] border-[#B99A64] text-white'
                                    : 'border-[#E7E5DE]'
                                }`}
                              >
                                {selected && <Check className="w-3.5 h-3.5" />}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2 mt-2 text-xs text-[#777B77]">
                              <span className="inline-flex items-center gap-1">
                                <Snowflake className="w-3.5 h-3.5 text-[#B99A64]" />
                                {t('rooms.fullAc')}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#B99A64]" />
                                {t('rooms.guestsMax', { count: room.maxGuests })}
                              </span>
                            </div>
                          </div>

                          <div className="pt-2 flex items-baseline justify-between">
                            {hasTariff ? (
                              <div>
                                <span className="text-lg font-semibold text-[#171A19]">
                                  {formatINR(room.quote.totalAmount)}
                                </span>
                                <span className="text-xs text-[#777B77] ml-1">
                                  ({room.quote.nights} {t('search.nights')})
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-[#9E7F4B] font-medium">
                                {t('rooms.tariffPending')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="ios-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-sm">
                    <p className="font-medium text-[#171A19]">
                      {t('booking.selectedRoomsCount', { count: selectedRooms.length })}
                    </p>
                    {selectedRooms.length > 0 && !allSelectedHaveTariff && (
                      <p className="text-xs text-[#C94B4B] mt-0.5">
                        {t('rooms.tariffPending')} — online checkout requires configured room tariff.
                      </p>
                    )}
                    {selectedRooms.length > 0 && totalCapacity < searchCriteria.guests && (
                      <p className="text-xs text-[#C94B4B] mt-0.5">
                        {t('booking.capacityWarning', { cap: totalCapacity })}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={selectedRooms.length === 0 || !allSelectedHaveTariff}
                    onClick={() => setStep(3)}
                    className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] disabled:bg-stone-300 text-white text-sm font-medium px-7 py-3 transition"
                  >
                    <span>{t('booking.continue')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* STEP 3: Guest Information */}
        {step === 3 && (
          <motion.div
            key="step-3"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <div className="ios-card p-6 sm:p-8">
              <div className="flex items-center justify-between mb-6">
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A19]">
                  {t('booking.step3Title')}
                </h1>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-medium text-[#777B77] hover:text-[#171A19] inline-flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {t('booking.back')}
                </button>
              </div>

              <form onSubmit={handleSubmit(handleGuestSubmit)} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                      {t('booking.fullName')} *
                    </label>
                    <input
                      {...register('fullName')}
                      className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                    />
                    {errors.fullName && (
                      <p className="text-xs text-[#C94B4B] mt-1">{errors.fullName.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                      {t('booking.mobile')} *
                    </label>
                    <input
                      {...register('phone')}
                      type="tel"
                      placeholder="+91 9876543210"
                      className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                    />
                    {errors.phone && (
                      <p className="text-xs text-[#C94B4B] mt-1">{errors.phone.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                      {t('booking.whatsappNumber')}
                    </label>
                    <input
                      {...register('whatsappNumber')}
                      type="tel"
                      className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                    />
                    {errors.whatsappNumber && (
                      <p className="text-xs text-[#C94B4B] mt-1">
                        {errors.whatsappNumber.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                      {t('booking.email')}
                    </label>
                    <input
                      {...register('email')}
                      type="email"
                      className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                    />
                    {errors.email && (
                      <p className="text-xs text-[#C94B4B] mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                      {t('booking.guestCount')} * (Max {totalCapacity})
                    </label>
                    <input
                      {...register('guestCount')}
                      type="number"
                      min={1}
                      max={totalCapacity}
                      className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                      {t('booking.idReference')}
                    </label>
                    <input
                      {...register('idPolicyReference')}
                      placeholder="Aadhaar / Passport / Driving Licence"
                      className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#777B77] mb-1.5">
                    {t('booking.specialRequests')}
                  </label>
                  <textarea
                    {...register('specialRequests')}
                    rows={3}
                    className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#B99A64]/40"
                  />
                </div>

                <div className="space-y-3 pt-2">
                  <label className="flex items-start gap-3 text-xs sm:text-sm text-[#171A19] cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('idPolicyAccepted')}
                      className="mt-0.5 rounded border-[#E7E5DE] text-[#B99A64] focus:ring-[#B99A64]"
                    />
                    <span>{t('booking.idConsent')}</span>
                  </label>
                  {errors.idPolicyAccepted && (
                    <p className="text-xs text-[#C94B4B]">{errors.idPolicyAccepted.message}</p>
                  )}

                  <label className="flex items-start gap-3 text-xs sm:text-sm text-[#171A19] cursor-pointer">
                    <input
                      type="checkbox"
                      {...register('whatsappOptIn')}
                      className="mt-0.5 rounded border-[#E7E5DE] text-[#248A59] focus:ring-[#248A59]"
                    />
                    <span>{t('booking.whatsappOptIn')}</span>
                  </label>
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={quoteLoading}
                    className="inline-flex items-center gap-2 rounded-full bg-[#151817] hover:bg-[#B99A64] text-white text-sm font-medium px-7 py-3.5 transition"
                  >
                    {quoteLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{t('booking.continue')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}

        {/* STEP 4: Backend-Verified Summary */}
        {step === 4 && serverQuote && (
          <motion.div
            key="step-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="ios-card p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between">
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A19]">
                {t('booking.step4Title')}
              </h1>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="text-xs font-medium text-[#777B77] hover:text-[#171A19] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t('booking.back')}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-[#F8F7F3] rounded-2xl p-5 border border-[#E7E5DE]">
              <div className="space-y-1.5 text-sm">
                <p className="text-xs uppercase tracking-wider text-[#B99A64] font-semibold">
                  {t('booking.step3Title')}
                </p>
                <p className="font-semibold text-[#171A19]">{guestInfo?.fullName}</p>
                <p className="text-[#777B77]">{guestInfo?.phone}</p>
                {guestInfo?.email && <p className="text-[#777B77]">{guestInfo.email}</p>}
                <p className="text-[#777B77]">
                  {t('booking.guestCount')}: {guestInfo?.guestCount}
                </p>
              </div>
              <div className="space-y-1.5 text-sm">
                <p className="text-xs uppercase tracking-wider text-[#B99A64] font-semibold">
                  Stay Dates
                </p>
                <p className="font-medium text-[#171A19]">
                  {formatDisplayDate(searchCriteria.checkIn, lang)} →{' '}
                  {formatDisplayDate(searchCriteria.checkOut, lang)}
                </p>
                <p className="text-[#777B77]">
                  {serverQuote.nights} {t('search.nights')} • {serverQuote.roomQuotes.length}{' '}
                  {t('search.rooms')}
                </p>
                <p className="text-[#777B77]">
                  {serverQuote.roomQuotes.map((r) => `#${r.roomNumber}`).join(', ')}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm border-t border-[#E7E5DE] pt-5">
              <div className="flex justify-between">
                <span className="text-[#777B77]">{t('booking.roomCharges')}</span>
                <span className="font-medium">{formatINR(serverQuote.bookingAmount)}</span>
              </div>
              {serverQuote.discountAmount > 0 && (
                <div className="flex justify-between text-[#248A59]">
                  <span>{t('booking.discount')}</span>
                  <span>-{formatINR(serverQuote.discountAmount)}</span>
                </div>
              )}
              {serverQuote.additionalCharges > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#777B77]">{t('booking.additionalCharges')}</span>
                  <span>{formatINR(serverQuote.additionalCharges)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#777B77]">{t('booking.taxes')}</span>
                <span>{formatINR(serverQuote.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold pt-3 border-t border-[#E7E5DE]">
                <span>{t('booking.totalPayable')}</span>
                <span className="text-[#171A19]">{formatINR(serverQuote.totalAmount)}</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#F0EEE8] p-4 text-xs text-[#777B77] flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#B99A64] shrink-0" />
              <span>{t('booking.holdNotice', { minutes: holdMinutes })}</span>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submittingBooking}
                onClick={handleCreateHoldAndProceed}
                className="inline-flex items-center gap-2 rounded-full bg-[#B99A64] hover:bg-[#9E7F4B] text-white text-sm font-medium px-7 py-3.5 shadow-sm transition"
              >
                {submittingBooking && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{t('booking.proceedToPayment')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 5: Online Payment */}
        {step === 5 && bookingRecord && (
          <motion.div
            key="step-5"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="ios-card p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B99A64]">
                  {t('booking.bookingReference')}: {bookingRecord.bookingReference}
                </p>
                <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A19] mt-1">
                  {t('booking.step5Title')}
                </h1>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#777B77]">{t('booking.totalPayable')}</p>
                <p className="text-2xl font-semibold text-[#171A19]">
                  {formatINR(bookingRecord.totalAmount)}
                </p>
              </div>
            </div>

            {paymentError && (
              <div className="rounded-xl bg-[#C94B4B]/10 border border-[#C94B4B]/30 p-4 text-sm text-[#C94B4B] space-y-2">
                <p>{paymentError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setBookingRecord(null);
                    setPaymentError('');
                    runAvailabilitySearch(searchCriteria);
                  }}
                  className="inline-flex items-center rounded-full bg-[#1D1D1F] text-white text-xs font-medium px-4 py-2"
                >
                  Refresh Availability &amp; Start Fresh Hold
                </button>
              </div>
            )}

            {paymentGatewayConfigured ? (
              <div className="space-y-4">
                {paymentGatewayMode === 'test' && (
                  <div className="rounded-2xl bg-[#F5F5F7] border border-[#D2D2D7]/80 p-4 text-xs text-[#1D1D1F] space-y-2">
                    <p className="font-semibold text-[#0071E3]">
                      Razorpay Free Test Mode Active (No Real Money Charged)
                    </p>
                    <p className="text-[#6E6E73]">
                      Use these official Razorpay sandbox instruments inside the checkout modal:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="rounded-xl bg-white border border-[#D2D2D7]/60 px-3 py-2">
                        <span className="text-[#6E6E73] block">Test UPI ID (Success / Fail)</span>
                        <code className="font-semibold">success@razorpay</code>{' '}
                        <span className="text-[#6E6E73]">/</span>{' '}
                        <code className="font-semibold">failure@razorpay</code>
                      </div>
                      <div className="rounded-xl bg-white border border-[#D2D2D7]/60 px-3 py-2">
                        <span className="text-[#6E6E73] block">Test Card (Any future expiry, CVV 123)</span>
                        <code className="font-semibold">4111 1111 1111 1111</code>
                      </div>
                    </div>
                  </div>
                )}

                <p className="text-sm text-[#6E6E73]">
                  Supported payment methods: UPI, Debit Cards, Credit Cards, Net Banking (secured by
                  Razorpay server-side verification).
                </p>
                <button
                  type="button"
                  disabled={paymentProcessing}
                  onClick={handleRazorpayCheckout}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-sm font-medium px-8 py-4 shadow-ios transition"
                >
                  {paymentProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CreditCard className="w-4 h-4" />
                  )}
                  <span>{t('booking.payViaRazorpay')}</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 text-sm text-amber-900 space-y-3">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  <span>Online Payment Gateway Awaiting Razorpay Test / Live Keys</span>
                </div>
                <p>{t('booking.paymentGatewayPending')}</p>
                <div className="rounded-xl bg-white/80 border border-amber-200 p-3.5 text-xs text-amber-950 space-y-1.5">
                  <p className="font-semibold">How to enable Razorpay Free Test Mode (₹0, no KYC needed):</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Sign in to Razorpay Dashboard and switch the top toggle to <strong>Test Mode</strong>.</li>
                    <li>Go to <strong>Account &amp; Settings → API Keys → Generate Test Key</strong>.</li>
                    <li>
                      Paste <code>RAZORPAY_KEY_ID=rzp_test_...</code> and{' '}
                      <code>RAZORPAY_KEY_SECRET=...</code> into <code>backend/.env</code> and restart the backend.
                    </li>
                  </ol>
                </div>
                <p className="text-xs text-amber-800">
                  Reference: <strong>{bookingRecord.bookingReference}</strong>
                </p>
              </div>
            )}
          </motion.div>
        )}

        {/* STEP 6: Confirmed Booking */}
        {step === 6 && confirmedData && (
          <motion.div
            key="step-6"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="ios-card p-6 sm:p-10 space-y-6 text-center"
          >
            <div className="w-16 h-16 rounded-full bg-[#248A59]/12 text-[#248A59] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#171A19]">
                {t('booking.step6Title')}
              </h1>
              <p className="text-sm text-[#777B77] mt-2">
                {t('booking.bookingReference')}:{' '}
                <strong className="text-[#171A19] text-base">
                  {confirmedData.booking.bookingReference}
                </strong>
              </p>
            </div>

            <div className="max-w-lg mx-auto bg-[#F8F7F3] rounded-2xl border border-[#E7E5DE] p-5 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-[#777B77]">{t('booking.fullName')}</span>
                <span className="font-medium">{confirmedData.booking.customer?.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777B77]">{t('search.rooms')}</span>
                <span className="font-medium">
                  {confirmedData.booking.rooms.map((r) => `#${r.roomNumber}`).join(', ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777B77]">{t('search.checkIn')}</span>
                <span className="font-medium">
                  {formatDisplayDate(confirmedData.booking.checkInDate, lang)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#777B77]">{t('search.checkOut')}</span>
                <span className="font-medium">
                  {formatDisplayDate(confirmedData.booking.checkOutDate, lang)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#E7E5DE] font-semibold">
                <span>{t('booking.totalPayable')}</span>
                <span>{formatINR(confirmedData.booking.totalAmount)}</span>
              </div>
            </div>

            {confirmedData.booking.whatsappOptIn && (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#248A59]/10 text-[#248A59] text-xs font-medium px-4 py-2">
                <MessageSquare className="w-4 h-4" />
                <span>
                  {siteData?.integrations?.whatsapp
                    ? t('booking.whatsappQueued')
                    : t('booking.whatsappPendingCreds')}
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-full border border-[#E7E5DE] px-5 py-2.5 text-sm font-medium hover:border-[#171A19]"
              >
                <Printer className="w-4 h-4" />
                {t('booking.printReceipt')}
              </button>
              <Link
                to="/booking-status"
                className="inline-flex items-center gap-2 rounded-full bg-[#151817] text-white px-6 py-2.5 text-sm font-medium"
              >
                {t('booking.checkStatusLink')}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
