import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, MessageSquare } from 'lucide-react';
import { fetchAdminNotifications, triggerWhatsAppNotification } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function AdminNotificationsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-notifications', statusFilter],
    queryFn: () => fetchAdminNotifications({ status: statusFilter || undefined })
  });

  const retryMut = useMutation({
    mutationFn: (notificationId) => triggerWhatsAppNotification({ notificationId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      showToast('Notification dispatch attempted.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const logs = data?.notifications || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
            WhatsApp Automation Logs
          </h1>
          <p className="text-xs sm:text-sm text-[#777B77] mt-1">
            Official Meta WhatsApp Cloud API delivery statuses, template previews, and retries
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-full border border-[#E7E5DE] bg-white px-4 py-2 text-xs font-medium"
        >
          <option value="">All Statuses</option>
          <option value="queued">Queued</option>
          <option value="sent">Sent</option>
          <option value="delivered">Delivered</option>
          <option value="read">Read</option>
          <option value="failed">Failed</option>
          <option value="awaiting_credentials">Awaiting Credentials</option>
        </select>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="ios-card p-8 text-center text-sm text-[#777B77]">Loading logs...</div>
        ) : logs.length === 0 ? (
          <div className="ios-card p-10 text-center text-sm text-[#777B77] flex flex-col items-center gap-2">
            <MessageSquare className="w-7 h-7 text-[#248A59]" />
            <span>No WhatsApp notifications logged yet.</span>
          </div>
        ) : (
          logs.map((n) => (
            <div key={n._id} className="ios-card p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B99A64]">
                    {n.messageCategory.replace('_', ' ')} • {n.booking?.bookingReference || 'N/A'}
                  </p>
                  <p className="text-sm font-medium mt-0.5">
                    {n.customer?.fullName || 'Guest'} ({n.whatsappNumber})
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F0EEE8] px-3 py-1 text-[11px] font-semibold uppercase">
                    {n.deliveryStatus.replace('_', ' ')}
                  </span>
                  {['failed', 'queued', 'awaiting_credentials'].includes(n.deliveryStatus) && (
                    <button
                      type="button"
                      onClick={() => retryMut.mutate(n._id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E7E5DE] px-3 py-1 text-xs font-medium hover:border-[#171A19]"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </div>
              </div>

              {n.formattedPreview && (
                <pre className="whitespace-pre-wrap text-xs bg-[#F8F7F3] border border-[#E7E5DE] rounded-xl p-3 font-sans text-[#171A19]/85">
                  {n.formattedPreview}
                </pre>
              )}

              {n.errorInfo && (
                <p className="text-xs text-[#C94B4B]">Status Note: {n.errorInfo}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
