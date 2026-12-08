import { useQuery } from '@tanstack/react-query';
import {
  BedDouble,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  IndianRupee,
  LogIn,
  LogOut,
  XCircle
} from 'lucide-react';
import { fetchAdminDashboard } from '../../services/adminApi';
import { formatINR } from '../../utils/dateUtils';

function BarTrendChart({ title, data, valueKey, labelKey, formatVal = (v) => v }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));

  return (
    <div className="ios-card p-6">
      <h3 className="font-serif text-lg font-semibold text-[#171A19] mb-4">{title}</h3>
      {data.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-[#777B77]">
          No recorded data yet for this period.
        </div>
      ) : (
        <div className="h-44 flex items-end gap-2 pt-4">
          {data.slice(-14).map((item) => {
            const val = Number(item[valueKey] || 0);
            const pct = Math.max(6, Math.round((val / max) * 100));
            return (
              <div
                key={item[labelKey]}
                className="flex-1 flex flex-col items-center gap-1.5 group min-w-0"
              >
                <span className="text-[10px] font-medium text-[#171A19] opacity-0 group-hover:opacity-100 transition truncate">
                  {formatVal(val)}
                </span>
                <div className="w-full flex items-end h-28 bg-[#F8F7F3] rounded-lg overflow-hidden p-0.5">
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full rounded-md bg-gradient-to-t from-[#B99A64] to-[#D6BC8B] transition-all"
                  />
                </div>
                <span className="text-[10px] text-[#777B77] truncate w-full text-center">
                  {String(item[labelKey]).slice(-5)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminOverviewPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: fetchAdminDashboard,
    refetchInterval: 60_000
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-white/80 animate-pulse" />
        ))}
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const charts = data?.charts || {};

  const cards = [
    { label: 'Total Rooms', value: kpis.totalRooms ?? 0, icon: BedDouble },
    { label: 'Available Today', value: kpis.availableRoomsToday ?? 0, icon: CheckCircle2 },
    { label: 'Occupied Today', value: kpis.occupiedRooms ?? 0, icon: BedDouble },
    { label: 'Upcoming Check-ins', value: kpis.upcomingCheckIns ?? 0, icon: LogIn },
    { label: 'Upcoming Check-outs', value: kpis.upcomingCheckOuts ?? 0, icon: LogOut },
    { label: "Today's Bookings", value: kpis.todayBookings ?? 0, icon: CalendarCheck2 },
    { label: 'Confirmed Bookings', value: kpis.totalConfirmedBookings ?? 0, icon: CheckCircle2 },
    { label: 'Pending Payments', value: kpis.pendingPayments ?? 0, icon: Clock },
    { label: 'Cancellations', value: kpis.cancellationCount ?? 0, icon: XCircle },
    { label: 'Monthly Revenue', value: formatINR(kpis.monthlyRevenue), icon: IndianRupee },
    { label: 'Total Revenue', value: formatINR(kpis.totalRevenue), icon: IndianRupee }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#171A19]">
          Property Overview
        </h1>
        <p className="text-xs sm:text-sm text-[#777B77] mt-1">
          Live operational metrics computed directly from MongoDB records
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="ios-card p-5 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#777B77]">{card.label}</p>
                <p className="text-2xl font-semibold text-[#171A19] mt-1.5">{card.value}</p>
              </div>
              <div className="h-9 w-9 rounded-xl bg-[#F8F7F3] border border-[#E7E5DE] flex items-center justify-center text-[#B99A64] shrink-0">
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <BarTrendChart
          title="Daily Booking Trends"
          data={charts.dailyBookings || []}
          valueKey="bookings"
          labelKey="date"
        />
        <BarTrendChart
          title="Monthly Revenue (INR)"
          data={charts.monthlyRevenue || []}
          valueKey="revenue"
          labelKey="month"
          formatVal={formatINR}
        />
        <BarTrendChart
          title="Upcoming Occupancy (%)"
          data={charts.occupancyTrends || []}
          valueKey="occupancyPercent"
          labelKey="date"
          formatVal={(v) => `${v}%`}
        />

        <div className="ios-card p-6 space-y-5">
          <h3 className="font-serif text-lg font-semibold text-[#171A19]">
            Payment & Status Distribution
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#777B77] mb-3">
                Payment Methods
              </p>
              {(charts.paymentBreakdown || []).length === 0 ? (
                <p className="text-xs text-[#777B77]">No captured payments yet.</p>
              ) : (
                <div className="space-y-2">
                  {charts.paymentBreakdown.map((p) => (
                    <div
                      key={p.method}
                      className="flex items-center justify-between text-xs bg-[#F8F7F3] rounded-xl px-3 py-2"
                    >
                      <span className="uppercase font-medium">{p.method}</span>
                      <span className="font-semibold">{formatINR(p.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider text-[#777B77] mb-3">
                Booking Statuses
              </p>
              {(charts.bookingStatusDistribution || []).length === 0 ? (
                <p className="text-xs text-[#777B77]">No bookings recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {charts.bookingStatusDistribution.map((s) => (
                    <div
                      key={s.status}
                      className="flex items-center justify-between text-xs bg-[#F8F7F3] rounded-xl px-3 py-2"
                    >
                      <span className="capitalize">{String(s.status).replace('_', ' ')}</span>
                      <span className="font-semibold">{s.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
