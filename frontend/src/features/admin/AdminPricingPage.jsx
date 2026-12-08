import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import {
  createAdminPricingRule,
  deleteAdminPricingRule,
  fetchAdminPricingRules,
  fetchAdminRooms
} from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function AdminPricingPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ['admin-pricing-rules'],
    queryFn: fetchAdminPricingRules
  });
  const { data: roomsData } = useQuery({
    queryKey: ['admin-rooms'],
    queryFn: fetchAdminRooms
  });

  const [form, setForm] = useState({
    name: '',
    ruleType: 'weekend',
    room: '',
    priority: 20,
    startDate: '',
    endDate: '',
    adjustmentType: 'percentage_markup',
    value: 10
  });

  const createMut = useMutation({
    mutationFn: createAdminPricingRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pricing-rules'] });
      setForm({ ...form, name: '' });
      showToast('Pricing rule created.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const deleteMut = useMutation({
    mutationFn: deleteAdminPricingRule,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-pricing-rules'] });
      showToast('Pricing rule deleted.', 'success');
    }
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Pricing, Taxes & Discounts</h1>
        <p className="text-xs sm:text-sm text-[#777B77] mt-1">
          Higher priority and room-specific rules override property-wide defaults deterministically
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMut.mutate({
            ...form,
            room: form.room || null,
            startDate: form.startDate || null,
            endDate: form.endDate || null,
            priority: Number(form.priority),
            value: Number(form.value)
          });
        }}
        className="ios-card p-6 space-y-4"
      >
        <h2 className="font-serif text-lg font-semibold">Create Pricing / Tax Rule</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <input
            type="text"
            required
            placeholder="Rule Name (e.g. Weekend Tariff)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          />
          <select
            value={form.ruleType}
            onChange={(e) => setForm({ ...form, ruleType: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          >
            <option value="base">Base Override</option>
            <option value="daily">Daily</option>
            <option value="weekend">Weekend</option>
            <option value="special_date">Special Date</option>
            <option value="seasonal">Seasonal</option>
            <option value="discount">Discount</option>
            <option value="tax">Tax</option>
            <option value="additional_charge">Additional Charge</option>
          </select>
          <select
            value={form.room}
            onChange={(e) => setForm({ ...form, room: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          >
            <option value="">All Rooms</option>
            {(roomsData?.rooms || []).map((r) => (
              <option key={r._id} value={r._id}>
                Room #{r.roomNumber}
              </option>
            ))}
          </select>
          <select
            value={form.adjustmentType}
            onChange={(e) => setForm({ ...form, adjustmentType: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          >
            <option value="fixed_rate">Fixed Nightly Rate (₹)</option>
            <option value="percentage_markup">Percentage Markup / Tax (%)</option>
            <option value="percentage_discount">Percentage Discount (%)</option>
            <option value="flat_amount">Flat Amount (₹)</option>
          </select>
          <input
            type="number"
            min={0}
            required
            placeholder="Value"
            value={form.value}
            onChange={(e) => setForm({ ...form, value: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          />
          <input
            type="number"
            min={0}
            placeholder="Priority (0-1000)"
            value={form.priority}
            onChange={(e) => setForm({ ...form, priority: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          />
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          />
          <input
            type="date"
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
          />
        </div>
        <button
          type="submit"
          disabled={createMut.isPending}
          className="inline-flex items-center gap-2 rounded-full bg-[#151817] text-white px-5 py-2.5 text-xs font-medium"
        >
          <Plus className="w-4 h-4 text-[#B99A64]" />
          Add Pricing Rule
        </button>
      </form>

      <div className="ios-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-[#777B77]">Loading rules...</div>
        ) : rules.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#777B77]">
            No custom pricing rules configured yet. Rooms use their base tariff.
          </div>
        ) : (
          <div className="divide-y divide-[#E7E5DE]">
            {rules.map((r) => (
              <div key={r._id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-xs text-[#777B77]">
                    {r.ruleType} • {r.adjustmentType} ({r.value}) • Priority {r.priority} •{' '}
                    {r.room ? `Room #${r.room.roomNumber}` : 'All Rooms'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteMut.mutate(r._id)}
                  className="p-2 text-[#C94B4B] hover:bg-[#C94B4B]/10 rounded-full"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
