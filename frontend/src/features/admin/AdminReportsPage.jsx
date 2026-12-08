import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { downloadAdminReportFile, fetchAdminReport } from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [type, setType] = useState('bookings');
  const [period, setPeriod] = useState('monthly');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const params = {
    type,
    period,
    ...(fromDate && toDate ? { fromDate, toDate } : {})
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-report', params],
    queryFn: () => fetchAdminReport(params)
  });

  const handleDownload = async (format) => {
    try {
      const blob = await downloadAdminReportFile({ ...params, format });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `aap-${type}-report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold">Business Reports</h1>
          <p className="text-xs sm:text-sm text-[#777B77] mt-1">
            Export real booking, revenue, occupancy, cancellation, and payment reports in Excel or PDF
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleDownload('xlsx')}
            className="inline-flex items-center gap-2 rounded-full bg-[#248A59] text-white px-4 py-2 text-xs font-medium"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => handleDownload('pdf')}
            className="inline-flex items-center gap-2 rounded-full bg-[#151817] text-white px-4 py-2 text-xs font-medium"
          >
            <FileText className="w-4 h-4 text-[#B99A64]" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="ios-card p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm">
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
        >
          <option value="bookings">Booking Report</option>
          <option value="revenue">Revenue Report</option>
          <option value="occupancy">Occupancy Report</option>
          <option value="cancellations">Cancellation Report</option>
          <option value="payments">Payment Report</option>
        </select>

        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
        >
          <option value="daily">Daily (Today)</option>
          <option value="weekly">Weekly (Last 7 Days)</option>
          <option value="monthly">Monthly (Current Month)</option>
        </select>

        <input
          type="date"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
          className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
        />
        <input
          type="date"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
          className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2.5"
        />
      </div>

      {data?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {Object.entries(data.summary).map(([k, v]) => (
            <div key={k} className="ios-card p-4">
              <p className="text-xs text-[#777B77] capitalize">{k.replace(/([A-Z])/g, ' $1')}</p>
              <p className="text-xl font-semibold mt-1">{String(v)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="ios-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#777B77]">Generating report...</div>
        ) : (data?.rows || []).length === 0 ? (
          <div className="p-10 text-center text-sm text-[#777B77] flex flex-col items-center gap-2">
            <Download className="w-6 h-6 text-[#B99A64]" />
            <span>No records found for this report period.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8F7F3] border-b border-[#E7E5DE] uppercase text-[#777B77]">
                <tr>
                  {(data.columns || []).map((c) => (
                    <th key={c.key} className="px-4 py-3">
                      {c.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E5DE]">
                {data.rows.map((row, idx) => (
                  <tr key={idx}>
                    {data.columns.map((c) => (
                      <td key={c.key} className="px-4 py-3">
                        {String(row[c.key] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
