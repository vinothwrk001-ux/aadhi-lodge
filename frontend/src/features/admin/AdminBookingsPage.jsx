import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Eye, MessageSquare, Plus, Search, X } from 'lucide-react';
import {
  cancelAdminBooking,
  createAdminWalkInBooking,
  fetchAdminBookingDetail,
  fetchAdminBookings,
  fetchAdminRooms,
  rescheduleAdminBooking,
  triggerWhatsAppNotification,
  updateAdminBookingStatus
} from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';
import { addDaysISO, formatDisplayDate, formatINR, getTodayLocalISO } from '../../utils/dateUtils';

const FILTER_TABS = [
  { key: '', label: 'All' },
  { key: 'today', label: 'Today' },
  { key: 'tomorrow', label: 'Tomorrow' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'pending', label: 'Pending' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' }
];

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [rescheduleDates, setRescheduleDates] = useState({ checkIn: '', checkOut: '' });
  const [cancelReason, setCancelReason] = useState('');

  const [walkInForm, setWalkInForm] = useState({
    roomIds: [],
    checkIn: getTodayLocalISO(),
    checkOut: addDaysISO(getTodayLocalISO(), 1),
    guestCount: 2,
    fullName: '',
    phone: '',
    email: '',
    markPaid: true,
    whatsappOptIn: true
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-bookings', filter, search, fromDate, toDate],
    queryFn: () =>
      fetchAdminBookings({
        filter: filter || undefined,
        search: search || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined
      })
  });

  const { data: roomsData } = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: fetchAdminRooms,
    enabled: walkInOpen
  });

  const { data: detailData } = useQuery({
    queryKey: ['admin-booking-detail', selectedId],
    queryFn: () => fetchAdminBookingDetail(selectedId),
    enabled: Boolean(selectedId)
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
    queryClient.invalidateQueries({ queryKey: ['admin-booking-detail'] });
    queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
  };

  const statusMut = useMutation({
    mutationFn: ({ id, action }) => updateAdminBookingStatus(id, { action }),
    onSuccess: () => {
      invalidateAll();
      showToast('Booking status updated.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const cancelMut = useMutation({
    mutationFn: ({ id, reason }) => cancelAdminBooking(id, reason),
    onSuccess: () => {
      invalidateAll();
      setCancelReason('');
      showToast('Booking cancelled and inventory released.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const rescheduleMut = useMutation({
    mutationFn: ({ id, payload }) => rescheduleAdminBooking(id, payload),
    onSuccess: () => {
      invalidateAll();
      showToast('Booking rescheduled.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const walkInMut = useMutation({
    mutationFn: (payload) => createAdminWalkInBooking(payload),
    onSuccess: () => {
      invalidateAll();
      setWalkInOpen(false);
      showToast('Walk-in / Desk booking created.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const bookings = data?.bookings || [];
  const detailBooking = detailData?.booking;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Booking Management</h1>
          <p className="text-xs sm:text-sm text-[#777B77] mt-1">
            Monitor reservations, check-ins, check-outs, payments, reschedules, and WhatsApp alerts
          </p>
        </div>

        <button
          type="button"
          onClick={() => setWalkInOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#151817] text-white px-5 py-2.5 text-xs font-medium"
        >
          <Plus className="w-4 h-4 text-[#B99A64]" />
          New Desk / Walk-In Booking
        </button>
      </div>

      {/* Filters & Search */}
      <div className="ios-card p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          {FILTER_TABS.map((t) => (
            <button
              key={t.key || 'all'}
              type="button"
              onClick={() => setFilter(t.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                filter === t.key
                  ? 'bg-[#151817] text-white'
                  : 'bg-[#F8F7F3] text-[#777B77] hover:text-[#171A19]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#777B77] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Booking Ref, Guest Name, or Mobile..."
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#777B77] shrink-0" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-3 flex items-center gap-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Bookings Mobile Cards + Desktop Table */}
      <div className="ios-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#777B77]">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#777B77]">
            No bookings found matching the selected filters.
          </div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-[#D2D2D7]/60">
              {bookings.map((b) => (
                <div key={b._id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#0071E3]">{b.bookingReference}</p>
                      <p className="text-sm font-semibold text-[#1D1D1F]">{b.customer?.fullName}</p>
                      <p className="text-xs text-[#6E6E73]">{b.customer?.phone}</p>
                    </div>
                    <span className="rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[10px] font-semibold uppercase">
                      {b.bookingStatus.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#6E6E73]">
                    <span>
                      {(b.rooms || []).map((r) => `#${r.roomNumber}`).join(', ')} •{' '}
                      {formatDisplayDate(b.checkInDate)} → {formatDisplayDate(b.checkOutDate)}
                    </span>
                    <strong className="text-[#1D1D1F]">{formatINR(b.totalAmount)}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(b._id);
                      setRescheduleDates({
                        checkIn: String(b.checkInDate).slice(0, 10),
                        checkOut: String(b.checkOutDate).slice(0, 10)
                      });
                    }}
                    className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D2D2D7] text-xs font-medium text-[#1D1D1F]"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Manage Booking
                  </button>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F8F7F3] border-b border-[#E7E5DE] text-[11px] uppercase tracking-wider text-[#777B77]">
                  <tr>
                    <th className="px-4 py-3.5">Booking Ref</th>
                    <th className="px-4 py-3.5">Guest</th>
                    <th className="px-4 py-3.5">Rooms</th>
                    <th className="px-4 py-3.5">Dates</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5DE]">
                  {bookings.map((b) => (
                    <tr key={b._id} className="hover:bg-[#F8F7F3]/60 transition">
                      <td className="px-4 py-3.5 font-semibold">{b.bookingReference}</td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{b.customer?.fullName}</p>
                        <p className="text-xs text-[#777B77]">{b.customer?.phone}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {(b.rooms || []).map((r) => `#${r.roomNumber}`).join(', ')}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {formatDisplayDate(b.checkInDate)} → {formatDisplayDate(b.checkOutDate)}
                        <span className="block text-[#777B77]">{b.nights}N • {b.guestCount}G</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium">{formatINR(b.totalAmount)}</p>
                        <p className="text-[10px] uppercase text-[#777B77]">{b.paymentStatus}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-[#F0EEE8] px-2.5 py-1 text-[11px] font-medium capitalize">
                          {b.bookingStatus.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(b._id);
                            setRescheduleDates({
                              checkIn: String(b.checkInDate).slice(0, 10),
                              checkOut: String(b.checkOutDate).slice(0, 10)
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E7E5DE] px-3 py-1.5 text-xs font-medium hover:border-[#171A19]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Booking Detail & Actions Modal */}
      {selectedId && detailBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="ios-card max-w-2xl w-full p-6 space-y-5 my-8">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-[#B99A64]">
                  {detailBooking.bookingReference}
                </p>
                <h2 className="font-serif text-2xl font-semibold">
                  {detailBooking.customer?.fullName}
                </h2>
                <p className="text-xs text-[#777B77]">
                  {detailBooking.customer?.phone} • {detailBooking.customer?.email || 'No email'}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedId(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8F7F3] rounded-2xl p-4 text-xs">
              <div>
                <span className="text-[#777B77] block">Check-in</span>
                <strong>{formatDisplayDate(detailBooking.checkInDate)}</strong>
              </div>
              <div>
                <span className="text-[#777B77] block">Check-out</span>
                <strong>{formatDisplayDate(detailBooking.checkOutDate)}</strong>
              </div>
              <div>
                <span className="text-[#777B77] block">Status</span>
                <strong className="uppercase">{detailBooking.bookingStatus}</strong>
              </div>
              <div>
                <span className="text-[#777B77] block">Total</span>
                <strong>
                  {formatINR(detailBooking.totalAmount)} ({detailBooking.paymentStatus})
                </strong>
              </div>
            </div>

            {/* Workflow Actions */}
            <div className="flex flex-wrap gap-2">
              {detailBooking.bookingStatus === 'pending_approval' && (
                <button
                  type="button"
                  onClick={() => statusMut.mutate({ id: detailBooking._id, action: 'approve' })}
                  className="rounded-full bg-[#248A59] text-white px-4 py-2 text-xs font-medium"
                >
                  Approve Booking
                </button>
              )}
              {detailBooking.paymentStatus !== 'paid' &&
                detailBooking.bookingStatus !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => statusMut.mutate({ id: detailBooking._id, action: 'mark_paid' })}
                    className="rounded-full bg-[#B99A64] text-white px-4 py-2 text-xs font-medium"
                  >
                    Mark Paid (Desk)
                  </button>
                )}
              {detailBooking.bookingStatus === 'confirmed' && (
                <button
                  type="button"
                  onClick={() => statusMut.mutate({ id: detailBooking._id, action: 'check_in' })}
                  className="rounded-full bg-[#151817] text-white px-4 py-2 text-xs font-medium"
                >
                  Mark Checked-In
                </button>
              )}
              {detailBooking.bookingStatus === 'checked_in' && (
                <button
                  type="button"
                  onClick={() => statusMut.mutate({ id: detailBooking._id, action: 'check_out' })}
                  className="rounded-full bg-[#151817] text-white px-4 py-2 text-xs font-medium"
                >
                  Mark Checked-Out
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await triggerWhatsAppNotification({ bookingId: detailBooking._id });
                  invalidateAll();
                  showToast('WhatsApp notification queued/dispatched.', 'success');
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#248A59]/40 text-[#248A59] px-4 py-2 text-xs font-medium"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Send WhatsApp Confirmation
              </button>
            </div>

            {/* Reschedule */}
            {!['cancelled', 'checked_out', 'expired'].includes(detailBooking.bookingStatus) && (
              <div className="border-t border-[#E7E5DE] pt-4 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#777B77]">
                  Reschedule Dates
                </p>
                <div className="flex flex-wrap gap-2 items-center">
                  <input
                    type="date"
                    value={rescheduleDates.checkIn}
                    onChange={(e) =>
                      setRescheduleDates((p) => ({ ...p, checkIn: e.target.value }))
                    }
                    className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-xs"
                  />
                  <input
                    type="date"
                    value={rescheduleDates.checkOut}
                    onChange={(e) =>
                      setRescheduleDates((p) => ({ ...p, checkOut: e.target.value }))
                    }
                    className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      rescheduleMut.mutate({ id: detailBooking._id, payload: rescheduleDates })
                    }
                    className="rounded-full bg-[#F0EEE8] hover:bg-[#151817] hover:text-white px-4 py-2 text-xs font-medium transition"
                  >
                    Apply Reschedule
                  </button>
                </div>
              </div>
            )}

            {/* Cancel */}
            {!['cancelled', 'checked_out'].includes(detailBooking.bookingStatus) && (
              <div className="border-t border-[#E7E5DE] pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C94B4B]">
                  Cancel Booking
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation..."
                    className="flex-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    disabled={!cancelReason.trim()}
                    onClick={() =>
                      cancelMut.mutate({ id: detailBooking._id, reason: cancelReason.trim() })
                    }
                    className="rounded-full bg-[#C94B4B] disabled:opacity-50 text-white px-4 py-2 text-xs font-medium"
                  >
                    Cancel Booking
                  </button>
                </div>
              </div>
            )}

            {/* Audit Trail */}
            {detailData?.auditLogs?.length > 0 && (
              <div className="border-t border-[#E7E5DE] pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#777B77]">
                  Audit Trail
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1.5 text-xs">
                  {detailData.auditLogs.map((log) => (
                    <div key={log._id} className="flex justify-between text-[#777B77]">
                      <span>
                        <strong className="text-[#171A19]">{log.action}</strong> ({log.actorRole})
                      </span>
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Walk-In / Desk Booking Modal */}
      {walkInOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              walkInMut.mutate({
                roomIds: walkInForm.roomIds,
                checkIn: walkInForm.checkIn,
                checkOut: walkInForm.checkOut,
                guestCount: Number(walkInForm.guestCount),
                guest: {
                  fullName: walkInForm.fullName,
                  phone: walkInForm.phone,
                  email: walkInForm.email
                },
                markPaid: walkInForm.markPaid,
                whatsappOptIn: walkInForm.whatsappOptIn,
                bookingSource: 'walk_in'
              });
            }}
            className="ios-card max-w-lg w-full p-6 space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold">New Desk / Walk-In Booking</h3>
              <button type="button" onClick={() => setWalkInOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <input
                type="text"
                required
                placeholder="Guest Full Name"
                value={walkInForm.fullName}
                onChange={(e) => setWalkInForm({ ...walkInForm, fullName: e.target.value })}
                className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
              />
              <input
                type="tel"
                required
                placeholder="Mobile Number"
                value={walkInForm.phone}
                onChange={(e) => setWalkInForm({ ...walkInForm, phone: e.target.value })}
                className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
              />
              <input
                type="date"
                required
                value={walkInForm.checkIn}
                onChange={(e) => setWalkInForm({ ...walkInForm, checkIn: e.target.value })}
                className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
              />
              <input
                type="date"
                required
                value={walkInForm.checkOut}
                onChange={(e) => setWalkInForm({ ...walkInForm, checkOut: e.target.value })}
                className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
              />
            </div>

            <div>
              <p className="text-xs text-[#777B77] mb-2">Select Room(s)</p>
              <div className="grid grid-cols-3 gap-2">
                {(roomsData?.rooms || []).map((r) => {
                  const checked = walkInForm.roomIds.includes(r._id);
                  return (
                    <button
                      key={r._id}
                      type="button"
                      onClick={() =>
                        setWalkInForm((prev) => ({
                          ...prev,
                          roomIds: checked
                            ? prev.roomIds.filter((id) => id !== r._id)
                            : [...prev.roomIds, r._id]
                        }))
                      }
                      className={`rounded-xl border p-2 text-xs font-medium ${
                        checked
                          ? 'bg-[#151817] text-white border-[#151817]'
                          : 'bg-[#F8F7F3] border-[#E7E5DE]'
                      }`}
                    >
                      #{r.roomNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={walkInForm.markPaid}
                  onChange={(e) => setWalkInForm({ ...walkInForm, markPaid: e.target.checked })}
                />
                <span>Mark Paid at Desk</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={walkInForm.whatsappOptIn}
                  onChange={(e) =>
                    setWalkInForm({ ...walkInForm, whatsappOptIn: e.target.checked })
                  }
                />
                <span>Send WhatsApp Alert</span>
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="rounded-full border border-[#E7E5DE] px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={walkInForm.roomIds.length === 0 || walkInMut.isPending}
                className="rounded-full bg-[#151817] text-white px-5 py-2 text-xs font-medium"
              >
                Create Booking
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
