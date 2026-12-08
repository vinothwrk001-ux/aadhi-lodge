import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle, Plus, Trash2, Upload } from 'lucide-react';
import {
  createAdminGalleryItem,
  deleteAdminGalleryItem,
  fetchAdminAuditLogs,
  fetchAdminGallery,
  fetchAdminSettings,
  testAdminRazorpay,
  updateAdminSettings,
  uploadAdminSiteAsset
} from '../../services/adminApi';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../services/api';

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: settingsData } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: fetchAdminSettings
  });
  const { data: galleryItems = [] } = useQuery({
    queryKey: ['admin-gallery'],
    queryFn: fetchAdminGallery
  });
  const { data: auditLogs = [] } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: fetchAdminAuditLogs
  });

  const [form, setForm] = useState(null);
  const [galleryForm, setGalleryForm] = useState({
    titleEn: '',
    category: 'exterior',
    imageUrl: ''
  });

  useEffect(() => {
    if (settingsData?.settings) {
      setForm(settingsData.settings);
    }
  }, [settingsData]);

  const saveMut = useMutation({
    mutationFn: updateAdminSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      queryClient.invalidateQueries({ queryKey: ['public-site-data'] });
      showToast('Website settings updated.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const addGalleryMut = useMutation({
    mutationFn: createAdminGalleryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['public-site-data'] });
      setGalleryForm({ titleEn: '', category: 'exterior', imageUrl: '' });
      showToast('Gallery item added.', 'success');
    },
    onError: (err) => showToast(extractErrorMessage(err), 'error')
  });

  const delGalleryMut = useMutation({
    mutationFn: deleteAdminGalleryItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-gallery'] });
      queryClient.invalidateQueries({ queryKey: ['public-site-data'] });
    }
  });

  const handleAssetUpload = async (file, onDone) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    try {
      const uploaded = await uploadAdminSiteAsset(fd);
      onDone(uploaded);
      showToast('Asset uploaded to Cloudinary.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const integrations = settingsData?.integrations || {};

  if (!form) return <div className="p-8 text-sm text-[#777B77]">Loading settings...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          Website Content, Integrations & Settings
        </h1>
        <p className="text-xs sm:text-sm text-[#777B77] mt-1">
          Manage public website copy, logo, contact details, policies, gallery, and check API readiness
        </p>
      </div>

      {/* Integration Status Panel */}
      <div className="ios-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-semibold">External Integrations Readiness</h2>
          <button
            type="button"
            onClick={async () => {
              try {
                const res = await testAdminRazorpay();
                showToast(`Razorpay connected cleanly (${res.mode.toUpperCase()} mode).`, 'success');
              } catch (err) {
                showToast(extractErrorMessage(err), 'error');
              }
            }}
            className="rounded-full border border-[#D2D2D7] bg-white hover:border-[#1D1D1F] px-4 py-1.5 text-xs font-medium transition"
          >
            Verify Razorpay Keys
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            {
              label: 'Razorpay Gateway',
              ok: integrations.razorpay,
              okLabel: integrations.razorpayMode === 'test' ? 'Test Mode Ready' : 'Live Ready'
            },
            { label: 'Meta WhatsApp Cloud API', ok: integrations.whatsapp, okLabel: 'Ready' },
            { label: 'Cloudinary Media', ok: integrations.cloudinary, okLabel: 'Ready' },
            { label: 'SMTP Email Service', ok: integrations.smtp, okLabel: 'Ready' }
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[#F8F7F3] border border-[#E7E5DE] p-3.5 flex items-center justify-between"
            >
              <span className="font-medium">{item.label}</span>
              {item.ok ? (
                <span className="inline-flex items-center gap-1 text-[#248A59] font-semibold">
                  <CheckCircle2 className="w-4 h-4" /> {item.okLabel}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <AlertCircle className="w-4 h-4" /> Awaiting Keys
                </span>
              )}
            </div>
          ))}
        </div>
        {!integrations.razorpay && (
          <p className="text-xs text-[#6E6E73]">
            Free Test Mode: Generate free <code>rzp_test_...</code> keys in Razorpay Dashboard (Test Mode → Account &amp; Settings → API Keys), set <code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> in <code>backend/.env</code>, restart the backend, and click <strong>Verify Razorpay Keys</strong>.
          </p>
        )}
      </div>

      {/* Editable Content & Contact */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMut.mutate({
            logoUrl: form.logoUrl,
            heroImageUrl: form.heroImageUrl,
            heroTitle: form.heroTitle,
            heroTagline: form.heroTagline,
            heroSubtitle: form.heroSubtitle,
            aboutTitle: form.aboutTitle,
            aboutContent: form.aboutContent,
            contact: form.contact,
            policies: form.policies,
            bookingConfig: {
              ...form.bookingConfig,
              holdMinutes: Number(form.bookingConfig?.holdMinutes || 15),
              defaultTaxPercent: Number(form.bookingConfig?.defaultTaxPercent || 0),
              freeCancellationHours: Number(form.bookingConfig?.freeCancellationHours ?? 24)
            }
          });
        }}
        className="ios-card p-6 space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="text-xs text-[#777B77]">Logo URL (or upload via Cloudinary)</label>
            <div className="flex gap-2 mt-1">
              <input
                value={form.logoUrl || ''}
                onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                placeholder="/images/logo.png or https://..."
                className="flex-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
              />
              <label className="rounded-xl border border-[#E7E5DE] px-3 py-2 text-xs flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) =>
                    handleAssetUpload(e.target.files?.[0], (u) =>
                      setForm((p) => ({ ...p, logoUrl: u.url, logoPublicId: u.publicId }))
                    )
                  }
                />
              </label>
            </div>
          </div>

          <div>
            <label className="text-xs text-[#777B77]">Contact Phone</label>
            <input
              value={form.contact?.phone || ''}
              onChange={(e) =>
                setForm({ ...form, contact: { ...form.contact, phone: e.target.value } })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-xs text-[#777B77]">WhatsApp Desk Number</label>
            <input
              value={form.contact?.whatsappNumber || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  contact: { ...form.contact, whatsappNumber: e.target.value }
                })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-xs text-[#777B77]">Contact Email</label>
            <input
              value={form.contact?.email || ''}
              onChange={(e) =>
                setForm({ ...form, contact: { ...form.contact, email: e.target.value } })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-xs text-[#777B77]">Default Tax (%)</label>
            <input
              type="number"
              min={0}
              max={40}
              value={form.bookingConfig?.defaultTaxPercent ?? 0}
              onChange={(e) =>
                setForm({
                  ...form,
                  bookingConfig: { ...form.bookingConfig, defaultTaxPercent: e.target.value }
                })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>

          <div>
            <label className="text-xs text-[#777B77]">Reservation Hold Expiry (Minutes)</label>
            <input
              type="number"
              min={5}
              max={120}
              value={form.bookingConfig?.holdMinutes ?? 15}
              onChange={(e) =>
                setForm({
                  ...form,
                  bookingConfig: { ...form.bookingConfig, holdMinutes: e.target.value }
                })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="text-xs text-[#777B77]">About Content (EN)</label>
            <textarea
              rows={3}
              value={form.aboutContent?.en || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  aboutContent: { ...form.aboutContent, en: e.target.value }
                })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>
          <div>
            <label className="text-xs text-[#777B77]">About Content (TA)</label>
            <textarea
              rows={3}
              value={form.aboutContent?.ta || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  aboutContent: { ...form.aboutContent, ta: e.target.value }
                })
              }
              className="w-full mt-1 rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saveMut.isPending}
            className="rounded-full bg-[#151817] text-white px-7 py-2.5 text-xs font-medium"
          >
            {saveMut.isPending ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Gallery Manager */}
      <div className="ios-card p-6 space-y-4">
        <h2 className="font-serif text-lg font-semibold">Gallery Management</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addGalleryMut.mutate({
              title: { en: galleryForm.titleEn, ta: galleryForm.titleEn },
              altText: { en: galleryForm.titleEn, ta: galleryForm.titleEn },
              category: galleryForm.category,
              imageUrl: galleryForm.imageUrl
            });
          }}
          className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm"
        >
          <input
            required
            placeholder="Title"
            value={galleryForm.titleEn}
            onChange={(e) => setGalleryForm({ ...galleryForm, titleEn: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
          />
          <select
            value={galleryForm.category}
            onChange={(e) => setGalleryForm({ ...galleryForm, category: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
          >
            <option value="exterior">Exterior</option>
            <option value="rooms">Rooms</option>
            <option value="facilities">Facilities</option>
            <option value="surroundings">Surroundings</option>
          </select>
          <input
            required
            placeholder="Image URL"
            value={galleryForm.imageUrl}
            onChange={(e) => setGalleryForm({ ...galleryForm, imageUrl: e.target.value })}
            className="rounded-xl border border-[#E7E5DE] bg-[#F8F7F3] px-3 py-2"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#151817] text-white text-xs font-medium px-4 py-2"
          >
            <Plus className="w-4 h-4 text-[#B99A64]" />
            Add Photo
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {galleryItems.map((item) => (
            <div key={item._id} className="relative rounded-xl overflow-hidden border border-[#E7E5DE]">
              <img src={item.imageUrl} alt="" className="w-full h-28 object-cover" />
              <div className="p-2 flex items-center justify-between text-xs bg-white">
                <span className="truncate">{item.title?.en}</span>
                <button
                  type="button"
                  onClick={() => delGalleryMut.mutate(item._id)}
                  className="text-[#C94B4B] p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Audit Logs */}
      <div className="ios-card p-6 space-y-3">
        <h2 className="font-serif text-lg font-semibold">Recent Security & Audit Logs</h2>
        <div className="max-h-60 overflow-y-auto divide-y divide-[#E7E5DE] text-xs">
          {auditLogs.slice(0, 20).map((log) => (
            <div key={log._id} className="py-2.5 flex flex-wrap justify-between gap-2">
              <span>
                <strong>{log.action}</strong> • {log.entityType} ({log.actor?.email || log.actorRole})
              </span>
              <span className="text-[#777B77]">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
