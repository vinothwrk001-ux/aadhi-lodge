import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { fetchAdminCustomerHistory, fetchAdminCustomers } from '../../services/adminApi';
import { formatDisplayDate, formatINR } from '../../utils/dateUtils';

export default function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-customers', search],
    queryFn: () => fetchAdminCustomers({ search: search || undefined })
  });

  const { data: historyData } = useQuery({
    queryKey: ['admin-customer-history', selectedCustomerId],
    queryFn: () => fetchAdminCustomerHistory(selectedCustomerId),
    enabled: Boolean(selectedCustomerId)
  });

  const customers = data?.customers || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Guest Directory</h1>
        <p className="text-xs sm:text-sm text-[#777B77] mt-1">
          Customer profiles, contact numbers, and complete stay history
        </p>
      </div>

      <div className="ios-card p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#777B77] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests by name, phone, or email..."
            className="w-full rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="ios-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#777B77]">Loading guests...</div>
        ) : customers.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#777B77]">No guests recorded yet.</div>
        ) : (
          <>
            <div className="md:hidden divide-y divide-[#D2D2D7]/60">
              {customers.map((c) => (
                <div key={c._id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1D1D1F] truncate">{c.fullName}</p>
                    <p className="text-xs text-[#6E6E73]">{c.phone}</p>
                    <p className="text-[11px] text-[#6E6E73] mt-0.5">
                      {c.totalBookings} stay(s) • {formatDisplayDate(c.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCustomerId(c._id)}
                    className="shrink-0 rounded-full border border-[#D2D2D7] px-3.5 py-2 text-xs font-medium"
                  >
                    View Stays
                  </button>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#F8F7F3] border-b border-[#E7E5DE] text-[11px] uppercase tracking-wider text-[#777B77]">
                  <tr>
                    <th className="px-4 py-3.5">Guest Name</th>
                    <th className="px-4 py-3.5">Mobile</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Reservations</th>
                    <th className="px-4 py-3.5">Registered</th>
                    <th className="px-4 py-3.5 text-right">History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7E5DE]">
                  {customers.map((c) => (
                    <tr key={c._id} className="hover:bg-[#F8F7F3]/60">
                      <td className="px-4 py-3.5 font-medium">{c.fullName}</td>
                      <td className="px-4 py-3.5">{c.phone}</td>
                      <td className="px-4 py-3.5 text-[#777B77]">{c.email || '-'}</td>
                      <td className="px-4 py-3.5">{c.totalBookings}</td>
                      <td className="px-4 py-3.5 text-xs text-[#777B77]">
                        {formatDisplayDate(c.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomerId(c._id)}
                          className="rounded-full border border-[#E7E5DE] px-3 py-1 text-xs font-medium hover:border-[#171A19]"
                        >
                          View Stays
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

      {selectedCustomerId && historyData && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="ios-card max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-semibold">
                  {historyData.customer.fullName}
                </h3>
                <p className="text-xs text-[#777B77]">{historyData.customer.phone}</p>
              </div>
              <button type="button" onClick={() => setSelectedCustomerId(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {historyData.bookings.map((b) => (
                <div
                  key={b._id}
                  className="rounded-xl bg-[#F8F7F3] p-3.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold">{b.bookingReference}</p>
                    <p className="text-[#777B77]">
                      {formatDisplayDate(b.checkInDate)} → {formatDisplayDate(b.checkOutDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold">{formatINR(b.totalAmount)}</p>
                    <p className="uppercase text-[#777B77]">{b.bookingStatus}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
