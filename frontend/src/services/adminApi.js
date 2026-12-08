import api from './api';

export const fetchAdminDashboard = async () => {
  const res = await api.get('/admin/dashboard');
  return res.data.data;
};

export const fetchAdminRooms = async () => {
  const res = await api.get('/admin/rooms');
  return res.data.data;
};

export const createAdminRoom = async (payload) => {
  const res = await api.post('/admin/rooms', payload);
  return res.data.data.room;
};

export const updateAdminRoom = async (id, payload) => {
  const res = await api.patch(`/admin/rooms/${id}`, payload);
  return res.data.data.room;
};

export const deleteAdminRoom = async (id, hard = false) => {
  const res = await api.delete(`/admin/rooms/${id}`, { params: { hard } });
  return res.data;
};

export const uploadAdminRoomImages = async (id, formData) => {
  const res = await api.post(`/admin/rooms/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res.data.data;
};

export const deleteAdminRoomImage = async (roomId, imageId) => {
  const res = await api.delete(`/admin/rooms/${roomId}/images/${imageId}`);
  return res.data.data;
};

export const createAdminRoomBlock = async (payload) => {
  const res = await api.post('/admin/rooms/blocks', payload);
  return res.data.data.block;
};

export const removeAdminRoomBlock = async (blockId) => {
  const res = await api.delete(`/admin/rooms/blocks/${blockId}`);
  return res.data.data;
};

export const fetchAdminPricingRules = async () => {
  const res = await api.get('/admin/pricing-rules');
  return res.data.data.rules;
};

export const createAdminPricingRule = async (payload) => {
  const res = await api.post('/admin/pricing-rules', payload);
  return res.data.data.rule;
};

export const deleteAdminPricingRule = async (id) => {
  const res = await api.delete(`/admin/pricing-rules/${id}`);
  return res.data;
};

export const fetchAdminBookings = async (params) => {
  const res = await api.get('/admin/bookings', { params });
  return res.data.data;
};

export const fetchAdminBookingDetail = async (id) => {
  const res = await api.get(`/admin/bookings/${id}`);
  return res.data.data;
};

export const createAdminWalkInBooking = async (payload) => {
  const res = await api.post('/admin/bookings', payload);
  return res.data.data.booking;
};

export const updateAdminBookingStatus = async (id, payload) => {
  const res = await api.patch(`/admin/bookings/${id}/status`, payload);
  return res.data.data.booking;
};

export const cancelAdminBooking = async (id, reason) => {
  const res = await api.post(`/admin/bookings/${id}/cancel`, { reason });
  return res.data.data;
};

export const rescheduleAdminBooking = async (id, payload) => {
  const res = await api.post(`/admin/bookings/${id}/reschedule`, payload);
  return res.data.data.booking;
};

export const fetchAdminCustomers = async (params) => {
  const res = await api.get('/admin/customers', { params });
  return res.data.data;
};

export const fetchAdminCustomerHistory = async (id) => {
  const res = await api.get(`/admin/customers/${id}`);
  return res.data.data;
};

export const fetchAdminNotifications = async (params) => {
  const res = await api.get('/admin/whatsapp/logs', { params });
  return res.data.data;
};

export const triggerWhatsAppNotification = async (payload) => {
  const res = await api.post('/admin/whatsapp/send', payload);
  return res.data.data.notification;
};

export const fetchAdminReport = async (params) => {
  const res = await api.get('/admin/reports', { params });
  return res.data.data;
};

export const downloadAdminReportFile = async (params) => {
  const res = await api.get('/admin/reports', {
    params,
    responseType: 'blob'
  });
  return res.data;
};

export const fetchAdminSettings = async () => {
  const res = await api.get('/admin/settings');
  return res.data.data;
};

export const updateAdminSettings = async (payload) => {
  const res = await api.patch('/admin/settings', payload);
  return res.data.data.settings;
};

export const uploadAdminSiteAsset = async (formData) => {
  const res = await api.post('/admin/settings/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return res.data.data;
};

export const fetchAdminGallery = async () => {
  const res = await api.get('/admin/gallery');
  return res.data.data.items;
};

export const createAdminGalleryItem = async (payload) => {
  const res = await api.post('/admin/gallery', payload);
  return res.data.data.item;
};

export const deleteAdminGalleryItem = async (id) => {
  const res = await api.delete(`/admin/gallery/${id}`);
  return res.data;
};

export const fetchAdminAuditLogs = async () => {
  const res = await api.get('/admin/audit-logs');
  return res.data.data.logs;
};

export const testAdminRazorpay = async () => {
  const res = await api.post('/admin/settings/test-razorpay');
  return res.data.data;
};
